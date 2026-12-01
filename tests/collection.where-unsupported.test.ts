import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { MongoLite } from '../src/index';

describe('$where is rejected rather than ignored', () => {
  let client: MongoLite;

  beforeEach(() => {
    client = new MongoLite(':memory:');
  });

  afterEach(async () => {
    await client.close();
  });

  it('find, nested $and and deleteMany all throw and delete nothing', async () => {
    const col = client.collection<{ _id?: string; n: number }>('w');
    await col.insertMany([{ n: 1 }, { n: 2 }]);
    const where = { $where: 'false' } as never;

    await assert.rejects(async () => col.find(where).toArray(), /\$where/);
    await assert.rejects(async () => col.find({ $and: [where] } as never).toArray(), /\$where/);
    await assert.rejects(async () => col.deleteMany(where), /\$where/);
    assert.strictEqual(await col.countDocuments({}), 2);
  });
});
