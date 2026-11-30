# MongoLite compared with the alternatives

MongoLite gives you the MongoDB Node driver API (`insertOne`, `find().toArray()`, `$set`, `aggregate`, `withTransaction`, `watch()`) on top of SQLite, inside your own process. This page is for deciding whether that's the right fit, or whether one of the alternatives suits you better.

MongoLite supports a subset of MongoDB. [COMPATIBILITY.md](./COMPATIBILITY.md) lists every operator, stage and API as supported, partial or unsupported. A parity suite runs the same scenarios against MongoLite and MongoDB 7.0 on every pull request.

This page reflects our reading of each project's documentation in November 2026. Projects change, so check their own docs before deciding. Corrections are welcome as issues or PRs.

## At a glance

|                                 | MongoLite                                              | NeDB / `@seald-io/nedb` | Pongo             | FerretDB              | mongodb-memory-server | lowdb     |
| ------------------------------- | ------------------------------------------------------ | ----------------------- | ----------------- | --------------------- | --------------------- | --------- |
| API                             | MongoDB driver                                         | NeDB's own, Mongo-like  | MongoDB driver    | MongoDB wire protocol | Real MongoDB          | Plain JS  |
| Storage                         | SQLite                                                 | In memory + append file | PostgreSQL        | PostgreSQL            | Real `mongod`         | JSON file |
| Runs in your process, no server | ✅                                                     | ✅                      | ❌ needs Postgres | ❌ server + Postgres  | ❌ spawns `mongod`    | ✅        |
| Aggregation pipeline            | Subset ([list](./COMPATIBILITY.md#aggregation-stages)) | ❌                      | Check its docs    | Most stages           | ✅                    | ❌        |
| Multi-document transactions     | ✅ (emulated on Cloudflare)                            | ❌                      | Check its docs    | ✅                    | ✅                    | ❌        |
| Browser                         | ✅ (sql.js)                                            | ✅                      | ❌                | ❌                    | ❌                    | ✅        |
| Cloudflare Durable Objects      | ✅                                                     | ❌                      | ❌                | ❌                    | ❌                    | ❌        |
| Dataset larger than memory      | ✅                                                     | ❌                      | ✅                | ✅                    | ✅                    | ❌        |

## When to pick something else

**You need exact MongoDB behaviour in tests.** Use [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server). It runs a real `mongod`, so every operator behaves as in production. MongoLite starts faster and doesn't download a binary, but it's a subset, and tests that depend on edge-case semantics should run against the real thing.

**You already run PostgreSQL.** [Pongo](https://github.com/event-driven-io/Pongo) gives you a MongoDB-style API on Postgres, and [FerretDB](https://www.ferretdb.com/) gives you a MongoDB-compatible server on Postgres that existing tools and drivers can connect to. Either keeps your data in a database you already operate. MongoLite is for when you don't want a database server at all.

**Your data is tiny and you want plain objects.** [lowdb](https://github.com/typicode/lowdb) reads and writes a JSON file and lets you use normal JavaScript on the result. There's no query language to learn.

**You need sync between browsers and a CouchDB server.** [PouchDB](https://pouchdb.com/) and [RxDB](https://rxdb.info/) are built around that replication model. MongoLite can replicate local writes to MongoDB or an HTTP endpoint ([SYNC.md](./SYNC.md)), but it isn't a multi-master sync system.

## When MongoLite fits

- **Your code already uses the MongoDB driver** and you want it to run without a server: a CLI, a desktop or Electron app, a local-first cache in front of a remote MongoDB, or a single-tenant service.
- **You're on Cloudflare Durable Objects** and want document queries over the object's SQLite storage. Pass `ctx.storage.sql` to the adapter ([CLOUDFLARE.md](./CLOUDFLARE.md)). As far as we know, no other MongoDB-API library has a Durable Objects adapter.
- **You're on NeDB** and want durable storage, indexes and aggregation without giving up Mongo-style queries. See [MIGRATING_FROM_NEDB.md](./MIGRATING_FROM_NEDB.md).
- **You want the same data code in Node and the browser.** The sql.js adapter runs the same API in the browser.

## Honest limits

- It's a subset. `$where`, `$text` with real text indexes, geo operators, positional update operators, `$setOnInsert`, `bulkWrite` and TTL indexes aren't supported. See [COMPATIBILITY.md](./COMPATIBILITY.md) for the full list.
- SQLite allows one writer at a time. Reads scale well with WAL mode, but heavy concurrent writes from many processes are a job for a database server.
- Change streams are local to the process (see [CHANGE_STREAMS.md](./CHANGE_STREAMS.md)).
- The default `node:sqlite` driver needs Node.js 24.16+ or 26.1+. On older Node, use the `better-sqlite3` entry point.
