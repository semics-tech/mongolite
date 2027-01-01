import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { MongoLite, DocumentWithId } from '../src/index';

interface Doc extends DocumentWithId {
  n: number;
}

describe('FindCursor iteration', () => {
  let client: MongoLite;
  const items = () => client.collection<Doc>('items');

  beforeEach(async () => {
    client = new MongoLite(':memory:');
    await items().insertMany([
      { _id: 'a', n: 1 },
      { _id: 'b', n: 2 },
      { _id: 'c', n: 3 },
    ]);
  });

  afterEach(async () => {
    await client.close();
  });

  it('next() walks the results then returns null', async () => {
    const cursor = items().find().sort({ n: 1 });
    assert.strictEqual((await cursor.next())?._id, 'a');
    assert.strictEqual((await cursor.next())?._id, 'b');
    assert.strictEqual((await cursor.next())?._id, 'c');
    assert.strictEqual(await cursor.next(), null);
    assert.strictEqual(await cursor.next(), null);
  });

  it('hasNext() does not consume a document', async () => {
    const cursor = items().find().sort({ n: 1 });
    assert.strictEqual(await cursor.hasNext(), true);
    assert.strictEqual(await cursor.hasNext(), true);
    assert.strictEqual((await cursor.next())?._id, 'a');
    await cursor.next();
    await cursor.next();
    assert.strictEqual(await cursor.hasNext(), false);
  });

  it('empty results: next() is null and hasNext() is false', async () => {
    const cursor = items().find({ n: 99 });
    assert.strictEqual(await cursor.hasNext(), false);
    assert.strictEqual(await cursor.next(), null);
  });

  it('for await yields every document, honouring sort, skip and limit', async () => {
    const ids: string[] = [];
    for await (const d of items().find().sort({ n: -1 }).skip(1).limit(2)) {
      ids.push(d._id);
    }
    assert.deepStrictEqual(ids, ['b', 'a']);
  });

  it('for await continues after next()', async () => {
    const cursor = items().find().sort({ n: 1 });
    await cursor.next();
    const ids: string[] = [];
    for await (const d of cursor) ids.push(d._id);
    assert.deepStrictEqual(ids, ['b', 'c']);
  });

  it('toArray still returns everything independently', async () => {
    const cursor = items().find().sort({ n: 1 });
    await cursor.next();
    assert.strictEqual((await cursor.toArray()).length, 3);
  });
});
