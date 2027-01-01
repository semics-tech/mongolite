import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { MongoLite, MongoLiteCollection, DocumentWithId } from '../src/index';

interface Doc extends DocumentWithId {
  name: string;
  age: number;
}

describe('driver-style { projection } option', () => {
  let client: MongoLite;
  let col: MongoLiteCollection<Doc>;

  beforeEach(async () => {
    client = new MongoLite(':memory:');
    await client.connect();
    col = client.collection<Doc>('p');
    await col.insertOne({ _id: '1', name: 'A', age: 1 });
    await col.insertOne({ _id: '2', name: 'B', age: 2 });
  });
  afterEach(async () => {
    await client.close();
  });

  it('find applies { projection }', async () => {
    const docs = await col
      .find({}, { projection: { name: 1, _id: 0 } })
      .sort({ name: 1 })
      .toArray();
    assert.deepStrictEqual(docs, [{ name: 'A' }, { name: 'B' }]);
  });

  it('findOne applies { projection }', async () => {
    const doc = await col.findOne({ name: 'A' }, { projection: { name: 1, _id: 0 } });
    assert.deepStrictEqual(doc, { name: 'A' });
  });

  it('findOne still accepts a bare projection', async () => {
    const doc = await col.findOne({ name: 'A' }, { age: 0, _id: 0 });
    assert.deepStrictEqual(doc, { name: 'A' });
  });

  it('find without options returns whole documents', async () => {
    const docs = await col.find({ name: 'A' }).toArray();
    assert.deepStrictEqual(docs, [{ _id: '1', name: 'A', age: 1 }]);
  });

  it('works inside a session', async () => {
    await client.withSession(async (session) => {
      await session.withTransaction(async () => {
        const doc = await col.findOne({ name: 'B' }, { projection: { age: 1, _id: 0 }, session });
        assert.deepStrictEqual(doc, { age: 2 });
        const docs = await col.find({}, { projection: { age: 1, _id: 0 }, session }).toArray();
        assert.strictEqual(docs.length, 2);
        assert.strictEqual(docs[0].name, undefined);
      });
    });
  });

  it('findOne does not treat { sort } as a projection', async () => {
    const asc = await col.findOne({}, { sort: { age: 1 } });
    assert.deepStrictEqual(asc, { _id: '1', name: 'A', age: 1 });
    const desc = await col.findOne({}, { sort: { age: -1 }, projection: { name: 1, _id: 0 } });
    assert.deepStrictEqual(desc, { name: 'B' });
  });

  it('find and findOne honour skip and limit options', async () => {
    const docs = await col.find({}, { sort: { age: 1 }, skip: 1 }).toArray();
    assert.deepStrictEqual(
      docs.map((d) => d._id),
      ['2']
    );
    assert.strictEqual((await col.find({}, { limit: 1 }).toArray()).length, 1);
    const one = await col.findOne({}, { sort: { age: 1 }, skip: 1 });
    assert.strictEqual(one?._id, '2');
  });

  it('sort option works inside a session', async () => {
    await client.withSession(async (session) => {
      const one = await col.findOne({}, { sort: { age: -1 }, session });
      assert.strictEqual(one?._id, '2');
    });
  });
});
