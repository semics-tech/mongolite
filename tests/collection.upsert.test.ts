import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { MongoLite } from '../src/index';
import type { DocumentWithId } from '../src/index';

interface Stock extends DocumentWithId {
  sku: string;
  qty?: number;
  note?: string;
  meta?: { site?: string };
}

describe('updateOne() upsert builds the document like MongoDB', () => {
  let client: MongoLite;

  beforeEach(async () => {
    client = new MongoLite(':memory:');
    await client.connect();
  });
  afterEach(async () => {
    await client.close();
  });

  it('copies filter equality fields, then applies $inc', async () => {
    const c = client.collection<Stock>('stock');
    const r = await c.updateOne({ sku: 'x' }, { $inc: { qty: 3 } }, { upsert: true });
    assert.ok(r.upsertedId);
    const doc = await c.findOne({ sku: 'x' });
    assert.deepStrictEqual({ sku: doc?.sku, qty: doc?.qty }, { sku: 'x', qty: 3 });
    assert.strictEqual(doc?._id, r.upsertedId);
  });

  it('copies filter equality fields alongside $set', async () => {
    const c = client.collection<Stock>('stock');
    await c.updateOne({ sku: 'y' }, { $set: { qty: 3 } }, { upsert: true });
    const doc = await c.findOne({ sku: 'y' });
    assert.strictEqual(doc?.qty, 3);
  });

  it('applies $setOnInsert only when inserting', async () => {
    const c = client.collection<Stock>('stock');
    await c.updateOne(
      { sku: 'z' },
      { $set: { qty: 1 }, $setOnInsert: { note: 'new' } },
      { upsert: true }
    );
    assert.strictEqual((await c.findOne({ sku: 'z' }))?.note, 'new');
    await c.updateOne(
      { sku: 'z' },
      { $inc: { qty: 1 }, $setOnInsert: { note: 'again' } },
      { upsert: true }
    );
    const doc = await c.findOne({ sku: 'z' });
    assert.strictEqual(doc?.note, 'new');
    assert.strictEqual(doc?.qty, 2);
    assert.strictEqual(await c.countDocuments({}), 1);
  });

  it('handles $eq, $and, dotted paths and ignores other operators', async () => {
    const c = client.collection<Stock>('stock');
    await c.updateOne(
      { $and: [{ sku: { $eq: 'a' } }, { 'meta.site': 'uk' }], qty: { $gt: 5 } } as never,
      { $set: { note: 'n' } },
      { upsert: true }
    );
    const doc = await c.findOne({ sku: 'a' });
    assert.deepStrictEqual(
      { sku: doc?.sku, site: doc?.meta?.site, qty: doc?.qty, note: doc?.note },
      { sku: 'a', site: 'uk', qty: undefined, note: 'n' }
    );
  });

  it('uses an _id from the filter', async () => {
    const c = client.collection<Stock>('stock');
    const r = await c.updateOne(
      { _id: 'abc', sku: 'q' } as never,
      { $inc: { qty: 1 } },
      { upsert: true }
    );
    assert.strictEqual(r.upsertedId, 'abc');
  });

  it('rejects prototype-polluting filter paths', async () => {
    const c = client.collection<Stock>('stock');
    await assert.rejects(
      c.updateOne({ '__proto__.polluted': true } as never, { $set: { qty: 1 } }, { upsert: true })
    );
    assert.strictEqual(({} as Record<string, unknown>).polluted, undefined);
  });

  it('does not pollute Object.prototype through constructor.prototype paths', async () => {
    const c = client.collection<Stock>('stock');
    await c.updateOne(
      { 'constructor.prototype.polluted2': true } as never,
      { $set: { qty: 1 } },
      { upsert: true }
    );
    assert.strictEqual(({} as Record<string, unknown>).polluted2, undefined);
  });
});
