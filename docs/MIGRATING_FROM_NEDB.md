# Migrating from NeDB to MongoLite

If you use [NeDB](https://github.com/louischatriot/nedb) or its maintained fork [`@seald-io/nedb`](https://github.com/seald/nedb), you already write MongoDB-style queries. MongoLite keeps those queries and stores the data in SQLite instead of an append-only file that's loaded into memory.

What you gain:

- **Data stays on disk.** NeDB loads the whole datastore into memory. MongoLite reads only the rows a query needs from a SQLite file.
- **Real indexes** on JSON paths, including unique and compound indexes.
- **Aggregation**: `$match`, `$group`, `$lookup`, `$unwind` and more (see [COMPATIBILITY.md](./COMPATIBILITY.md)).
- **Multi-document transactions** with `session.withTransaction`.
- **TypeScript types** that ship with the package.
- **One file for many collections.** NeDB uses one file per datastore. MongoLite keeps every collection in a single SQLite file.

What changes is the client API. NeDB has its own method names (`insert`, `update`, `remove`). MongoLite uses the MongoDB Node driver names (`insertOne`, `updateMany`, `deleteOne`). The rest of this page maps one to the other.

## Install

```bash
npm install @semics-tech/mongolite
```

The default driver is Node's built-in `node:sqlite`, which needs Node.js 24.16+ or 26.1+. On older Node, import `@semics-tech/mongolite/better-sqlite3` instead.

## Opening a database

```js
// NeDB
import Datastore from '@seald-io/nedb';
const users = new Datastore({ filename: './data/users.db', autoload: true });
```

```js
// MongoLite
import { MongoLite } from '@semics-tech/mongolite';
const client = new MongoLite('./data/app.sqlite'); // or ':memory:'
await client.connect();
const users = client.collection('users');
```

`new Datastore()` with no filename (in memory) becomes `new MongoLite(':memory:')`.

## Method by method

Callbacks aren't supported, so every method returns a promise. If you used the `*Async` methods in `@seald-io/nedb`, most changes are just renames.

| NeDB                                                    | MongoLite                                                            |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| `db.insert(doc)`                                        | `users.insertOne(doc)`                                               |
| `db.insert([doc1, doc2])`                               | `users.insertMany([doc1, doc2])`                                     |
| `db.find(query)`                                        | `users.find(query).toArray()`                                        |
| `db.find(query).sort(s).skip(n).limit(m)`               | `users.find(query).sort(s).skip(n).limit(m).toArray()`               |
| `db.find(query, { name: 1 })` (projection)              | `users.find(query).project({ name: 1 }).toArray()`                   |
| `db.findOne(query)`                                     | `users.findOne(query)`                                               |
| `db.findOne(query, { name: 1 })`                        | `users.findOne(query, { name: 1 })`                                  |
| `db.count(query)`                                       | `users.countDocuments(query)`                                        |
| `db.update(query, { $set: ... })`                       | `users.updateOne(query, { $set: ... })`                              |
| `db.update(query, update, { multi: true })`             | `users.updateMany(query, update)`                                    |
| `db.update(query, newDoc)` (no operators: replaces doc) | `users.replaceOne(query, newDoc)`                                    |
| `db.update(query, update, { upsert: true })`            | `users.updateOne(query, update, { upsert: true })`                   |
| `db.update(..., { returnUpdatedDocs: true })`           | `users.findOneAndUpdate(query, update, { returnDocument: 'after' })` |
| `db.remove(query)`                                      | `users.deleteOne(query)`                                             |
| `db.remove(query, { multi: true })`                     | `users.deleteMany(query)`                                            |
| `db.remove({}, { multi: true })`                        | `users.deleteMany({})` or `users.drop()`                             |
| `db.ensureIndex({ fieldName: 'email', unique: true })`  | `users.createIndex({ email: 1 }, { unique: true })`                  |
| `db.removeIndex('email')`                               | `users.dropIndex('users_email_1')` (names come from `listIndexes()`) |

Results come back in the driver's shape, not NeDB's. `updateOne` returns `{ matchedCount, modifiedCount, upsertedId }` rather than `numAffected`. `deleteMany` returns `{ deletedCount }`.

## A worked example

```js
// NeDB (@seald-io/nedb, promise API)
const doc = await db.insertAsync({ name: 'Ada', tags: ['admin'], visits: 0 });
await db.updateAsync({ _id: doc._id }, { $inc: { visits: 1 }, $push: { tags: 'beta' } });
const admins = await db.findAsync({ tags: 'admin' }).sort({ name: 1 }).limit(10);
const total = await db.countAsync({ visits: { $gte: 1 } });
await db.removeAsync({ name: 'Ada' }, {});
```

```js
// MongoLite
const { insertedId } = await users.insertOne({ name: 'Ada', tags: ['admin'], visits: 0 });
await users.updateOne({ _id: insertedId }, { $inc: { visits: 1 }, $push: { tags: 'beta' } });
const admins = await users.find({ tags: 'admin' }).sort({ name: 1 }).limit(10).toArray();
const total = await users.countDocuments({ visits: { $gte: 1 } });
await users.deleteOne({ name: 'Ada' });
```

## Queries

These work the same way: `$lt`, `$lte`, `$gt`, `$gte`, `$in`, `$nin`, `$ne`, `$exists`, `$regex` (a `RegExp` object or a string with `$options`), `$size`, `$elemMatch`, `$or`, `$and`, `$not`, and dot notation for nested fields. MongoLite also has `$nor`, `$all`, `$type` and `$mod`.

`Date` values go in and come back as `Date` objects.

**Not supported: `$where`.** Rewrite it as a normal filter, or with `$expr` inside an `aggregate()` `$match`. Don't pass `$where` to MongoLite. It currently ignores the operator rather than throwing, so the query matches more documents than you meant.

## Updates

`$set`, `$unset`, `$inc`, `$min`, `$max`, `$push` with `$each`, `$addToSet`, `$pop` and `$pull` work as in NeDB. MongoLite adds `$mul` and `$currentDate`.

**Not supported: `$push` with `$slice`.** It's currently ignored, so the array isn't trimmed. Trim it in a separate step.

Upserts: on MongoLite 1.7.0 a document created by an upsert is built from the `$set` fields only. The fields in your query filter aren't copied in. Put every field you need in `$set`.

## `_id`

NeDB generates a 16-character random string. MongoLite generates a 24-character hex string. Both are strings, and any `_id` you supply yourself is kept, so the migration script below preserves your existing ids.

## Things NeDB has that MongoLite doesn't

| NeDB feature                                       | What to do in MongoLite                                                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `timestampData: true` (`createdAt`/`updatedAt`)    | Set them yourself, for example `$currentDate: { updatedAt: true }` on updates                            |
| TTL indexes (`expireAfterSeconds`)                 | Not supported. Delete expired documents on a timer with `deleteMany({ expiresAt: { $lt: new Date() } })` |
| `sparse` indexes                                   | Not supported (see [COMPATIBILITY.md](./COMPATIBILITY.md))                                               |
| `compactDatafile()` / autocompaction               | Not needed: SQLite reuses free space. Run `VACUUM` with the `sqlite3` CLI if you want the file smaller   |
| Unique violations as `errorType: 'uniqueViolated'` | The insert or update throws an error whose message contains `UNIQUE constraint failed`                   |
| Callback API                                       | Use `await`, or `.then()`                                                                                |

## Moving your data across

Load each NeDB file with NeDB itself, which reads its `$$date` and `$$deleted` markers correctly, then write the documents to MongoLite in one `insertMany`. `insertMany` runs as a single SQLite transaction, so a failure leaves the collection empty rather than half filled.

```js
// migrate-nedb.mjs
import Datastore from '@seald-io/nedb';
import { MongoLite } from '@semics-tech/mongolite';

const files = { users: './data/users.db', orders: './data/orders.db' };

const client = new MongoLite('./data/app.sqlite');
await client.connect();

for (const [name, filename] of Object.entries(files)) {
  const old = new Datastore({ filename });
  await old.loadDatabaseAsync();
  const docs = await old.findAsync({});
  const collection = client.collection(name);
  if (docs.length) await collection.insertMany(docs);
  console.log(`${name}: ${docs.length} documents`);
}

await client.close();
```

Then recreate your indexes with `createIndex`, and check the counts with `countDocuments()` before you switch the app over.

## Further reading

- [API reference](./API.md)
- [MongoDB compatibility, operator by operator](./COMPATIBILITY.md)
- [Running in the browser and on Cloudflare Durable Objects](../README.md)
