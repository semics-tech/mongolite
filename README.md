# MongoLite

[![CI](https://github.com/semics-tech/mongolite/actions/workflows/ci.yml/badge.svg)](https://github.com/semics-tech/mongolite/actions/workflows/ci.yml)
[![NPM version](https://img.shields.io/npm/v/@semics-tech/mongolite.svg)](https://www.npmjs.com/package/@semics-tech/mongolite)
[![Codecov](https://codecov.io/gh/semics-tech/mongolite/branch/master/graph/badge.svg)](https://codecov.io/gh/semics-tech/mongolite)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**The MongoDB Node driver API, embedded, on top of SQLite.** `insertOne`, `find`, `updateOne`, `aggregate` and change streams against a local SQLite file, an in-memory database, the browser (sql.js) or a Cloudflare Durable Object — no MongoDB server, no `mongod` binary.

Behaviour is checked against **real MongoDB**: the [parity suite](./tests/parity/README.md) runs the same find, projection, sort, query-operator, aggregation and transaction scenarios against MongoLite and MongoDB 7.0 on every pull request and fails if the results differ. What is and isn't supported is listed operator by operator in [COMPATIBILITY.md](./docs/COMPATIBILITY.md).

## Why MongoLite?

- You want a MongoDB-style API without running a MongoDB server
- You need a lightweight, embedded database for local apps, CLIs, or testing
- You want simple file-based persistence with zero infrastructure overhead
- You want a persistent, high-performance local cache in front of a remote MongoDB, one that survives restarts and network interruptions, without giving up Mongo's query semantics (including things that are natural in a document model but awkward in SQL, like layered/override queries)

## Features

- **MongoDB-compatible API** — `insertOne`, `findOne`, `updateOne`, `deleteOne`, `find`, `aggregate` (a subset of stages: `$match`, `$project`, `$addFields`, `$sort`, `$limit`, `$skip`, `$count`, `$group`, `$unwind`, `$lookup`, `$replaceRoot`; unknown stages throw), and more
- **SQLite persistence** — single file, zero configuration, works offline
- **Automatic `_id` generation** — UUID assigned on insert if not provided
- **WAL mode** — Write-Ahead Logging for better concurrent read access, on by default
- **Shared connections** — opt into one pooled connection per file per process
- **Rich query operators** — `$eq`, `$gt`, `$in`, `$and`, `$or`, `$elemMatch`, `$regex`, and more
- **Update operators** — `$set`, `$inc`, `$push`, `$pull`, `$addToSet`, `$mul`, and more
- **Indexing** — create, list, and drop indexes including unique and compound indexes
- **Change streams** — real-time change tracking via `collection.watch()`
- **MongoDB sync** — replicate local writes upstream, surviving restarts and offline periods
- **HTTP sync** — post the same changes to a remote API when MongoDB is unreachable
- **JSON safety** — validates documents before insert, and a corrupted row can't break queries for the rest of the collection
- **TypeScript** — fully typed with strict mode

## Installation

```bash
npm install @semics-tech/mongolite
```

The default driver is Node's built-in `node:sqlite` (needs **Node.js 24.16+ or 26.1+**), so there's no native addon to install or
build. On older Node.js, or if you'd rather use a native driver, import
`@semics-tech/mongolite/better-sqlite3` instead; see [Native `node:sqlite` vs. `better-sqlite3`](#native-nodesqlite-vs-better-sqlite3) below.

Ships both ESM (`import`) and CommonJS (`require`) builds — use whichever your project already uses.

## Quick Start

```typescript
import { MongoLite } from '@semics-tech/mongolite';

async function main() {
  const client = new MongoLite('./myapp.sqlite');
  // Use ':memory:' for an ephemeral in-memory database

  const users = client.collection('users');

  // Insert
  const result = await users.insertOne({ name: 'Alice', age: 30 });

  // Find
  const user = await users.findOne({ name: 'Alice' });

  // Update
  await users.updateOne({ name: 'Alice' }, { $set: { age: 31 } });

  // Delete
  await users.deleteOne({ name: 'Alice' });

  await client.close();
}

main();
```

### Transactions

Multi-document transactions work on the Node (`node:sqlite`, `better-sqlite3`) and sql.js adapters. On the Cloudflare Durable Object adapter they are emulated with an undo log (not MongoDB-identical: writes apply immediately and are undone on abort, DDL is not undone, and it is untested on real workerd). Pass `ctx.storage` as the adapter's second argument and call `await client.connect()` at start-up so an interrupted transaction is rolled back; see compatibility below.
Pass `{ session }` to every call that belongs in the transaction. It commits when the callback resolves and rolls back if it throws.

```typescript
const session = client.startSession();
try {
  await session.withTransaction(async () => {
    await orders.insertOne({ sku: 'a' }, { session });
    await stock.updateOne({ sku: 'a' }, { $inc: { qty: -1 } }, { session });
  });
} finally {
  await session.endSession();
}
```

SQLite allows one writer at a time, so isolation is serializable. `withTransaction` does not retry by default. Pass `{ maxRetries }` (experimental, default 0, max 10) to re-run the callback when SQLite reports a busy writer (`TransactionBusyError`), so the callback must be safe to re-run:

```typescript
await session.withTransaction(
  async () => {
    /* ... */
  },
  { maxRetries: 3 }
);
```

See [compatibility](./docs/COMPATIBILITY.md#transactions-partial-emulated-on-cloudflare) for the differences from MongoDB.

### Benchmarks

```bash
git clone https://github.com/semics-tech/mongolite && cd mongolite
npm ci
npm run benchmark   # runs scripts/benchmark.ts, ~20 s
```

The published numbers are mongolite 1.6.0, run on 2026-10-29 in a Linux arm64 container (2 vCPUs of an Apple-silicon host, 4 GB RAM) on Node.js 24.22 with the built-in `node:sqlite` driver, 10,000 documents, one run. Expect yours to differ; method and caveats are in [Benchmarks](./docs/BENCHMARKS.md).

## Explore a database from the terminal

```bash
npx @semics-tech/mongolite
```

Picks up the SQLite files around you, lists the collections it finds inside,
and builds queries out of plain-English choices — "age is at least 30",
"skills contains SQL" — using fields inferred from your actual documents. It
prints the MongoDB filter it built alongside the results, and raw filters and
raw SQL are a menu item away when you want them. See [the CLI docs](./docs/CLI.md).

## How does it compare?

|                                                     | MongoLite   | lowdb                    | better-sqlite3 (raw) | NeDB                        | PouchDB                     | MongoDB |
| --------------------------------------------------- | ----------- | ------------------------ | -------------------- | --------------------------- | --------------------------- | ------- |
| MongoDB-style query API (`$set`, `$elemMatch`, ...) | ✅          | ❌ (plain object access) | ❌ (raw SQL)         | ✅ (no aggregation)         | ❌ (Mango/CouchDB-style)    | ✅      |
| Runs in the browser                                 | ✅ (sql.js) | ✅                       | ❌ (native binding)  | ✅                          | ✅ (IndexedDB)              | ❌      |
| Runs on the edge (Cloudflare Durable Objects)       | ✅          | ❌                       | ❌ (native binding)  | ❌                          | ❌                          | ❌      |
| Zero infrastructure (no server process)             | ✅          | ✅                       | ✅                   | ✅                          | ✅                          | ❌      |
| TypeScript, strict mode                             | ✅          | ✅                       | ✅                   | ⚠️ (community types)        | ⚠️ (community types)        | ✅      |
| Actively maintained                                 | ✅          | ✅                       | ✅                   | ⚠️ (little recent activity) | ⚠️ (varies; check the repo) | ✅      |

_Comparison reflects our understanding of each project's documentation at the time of writing and may be out of date; check each project for current details. MongoLite supports a subset of MongoDB's aggregation stages and has partial multi-document transaction support (`session.withTransaction` on the Node and sql.js adapters, emulated with an undo log on Cloudflare; see [compatibility](./docs/COMPATIBILITY.md)); an experimental opt-in retry for busy writers is available via `withTransaction(fn, { maxRetries })`._

MongoLite's niche: the MongoDB query API you already know, running anywhere SQLite runs — a local file, an in-memory test database, the browser, or a Cloudflare Durable Object — without standing up a MongoDB server.

## Documentation

| Topic                                                | Description                                                                         |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [API Reference](./docs/API.md)                       | Full API docs: methods, query operators, update operators                           |
| [MongoDB Compatibility](./docs/COMPATIBILITY.md)     | Supported, partial and unsupported operators, stages and APIs                       |
| [Migrating from NeDB](./docs/MIGRATING_FROM_NEDB.md) | NeDB to MongoLite, method by method, plus a data migration script                   |
| [Comparison](./docs/COMPARISON.md)                   | MongoLite against NeDB, Pongo, FerretDB, mongodb-memory-server and lowdb            |
| [Change Streams](./docs/CHANGE_STREAMS.md)           | Real-time change tracking with `collection.watch()`                                 |
| [Syncing to MongoDB](./docs/SYNC.md)                 | Replication to an upstream MongoDB, directly or through an HTTP API                 |
| [JSON Safety](./docs/JSON_SAFETY.md)                 | Document validation and corrupted data recovery                                     |
| [CLI](./docs/CLI.md)                                 | `npx @semics-tech/mongolite` — guided explorer for browsing and querying a database |
| [Query Debugger](./docs/DEBUGGER.md)                 | The older command-driven REPL (`npx @semics-tech/mongolite --repl`)                 |
| [Benchmarks](./docs/BENCHMARKS.md)                   | Performance benchmarks and storage characteristics                                  |
| [Cloudflare Durable Objects](./docs/CLOUDFLARE.md)   | Using MongoLite inside a Cloudflare Durable Object                                  |
| [Blog](https://mongolite.ai-mee.blog)                | Articles and release notes                                                          |

## Backend Examples

### SQLite file (Node.js / Bun)

```typescript
import { MongoLite } from '@semics-tech/mongolite';

const client = new MongoLite('./myapp.sqlite');
await client.connect();
const users = client.collection('users');
await users.insertOne({ name: 'Alice', age: 30 });
await client.close();
```

### Connection options

```typescript
const client = new MongoLite({
  filePath: './myapp.sqlite',
  WAL: true, // Write-Ahead Logging. Default: true
  busyTimeout: 5000, // ms to wait for a lock before SQLITE_BUSY. Default: 5000
  shared: true, // reuse one connection per file in this process. Default: false
  readOnly: false,
  verbose: false,
});
```

#### Sharing one connection across a process

Applications often end up with several clients pointing at the same database file
— a module-level client, a background job, a request handler — each opening its
own connection, and each then hand-rolling an instance cache to avoid the
resulting lock contention. `shared: true` moves that into the library:

```typescript
// Both resolve to the same file, so they share a single SQLite connection.
const a = new MongoLite({ filePath: './app.sqlite', shared: true });
const b = new MongoLite({ filePath: './app.sqlite', shared: true });

await a.close(); // b keeps working — the handle is reference counted
await b.close(); // last holder out actually closes it
```

Connections are only shared when the resolved path _and_ every setting that
changes the handle's behaviour match. `:memory:` databases are never shared,
since two `:memory:` opens are two unrelated databases.

This dedupes connections **within a process only**. Separate processes each get
their own, so cross-process contention is handled by WAL mode and `busyTimeout`
instead.

### In-memory (tests / ephemeral)

```typescript
import { MongoLite } from '@semics-tech/mongolite';

const client = new MongoLite(':memory:');
await client.connect();
const users = client.collection('users');
await users.insertOne({ name: 'Alice', age: 30 });
// Data is discarded when the process exits
await client.close();
```

### `better-sqlite3` (optional, for Node.js <24.16 or Bun)

The default backend above uses Node's built-in `node:sqlite` module, which
needs Node.js 24.16+ or 26.1+. If you're on an older Node.js runtime, or you
simply prefer the more battle-tested native addon, import from the
`@semics-tech/mongolite/better-sqlite3` entry point instead. `better-sqlite3` is an
**optional dependency** — install it yourself if it wasn't already pulled in:

```bash
npm install better-sqlite3
```

```typescript
import { MongoLite } from '@semics-tech/mongolite/better-sqlite3';

const client = new MongoLite('./myapp.sqlite');
await client.connect();
const users = client.collection('users');
await users.insertOne({ name: 'Alice', age: 30 });
await client.close();
```

<a id="native-nodesqlite-vs-better-sqlite3"></a>

> **Which one should I use?** `node:sqlite` (the default) is not yet stable
> upstream: Node.js still labels it Stability 1.2 (release candidate), though
> it requires no native build step, which is why it's the default here.
> `better-sqlite3` is the older, more battle-tested native
> addon — reach for it if you're stuck on Node.js <24.16, targeting Bun without
> a `node:sqlite` polyfill, or want to avoid depending on a Node.js API that is
> still a release candidate in production. Both implement the same `IDatabaseAdapter`
> interface, so switching between them is a one-line import change.

### Browser (via sql.js)

Requires [sql.js](https://www.npmjs.com/package/sql.js) (`npm install sql.js`).

```typescript
import initSqlJs from 'sql.js';
import { MongoLite, BrowserSqliteAdapter } from '@semics-tech/mongolite';

const SQL = await initSqlJs({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/sql.js/dist/${file}`,
});
const sqlJsDb = new SQL.Database(); // in-memory; use OPFS/IndexedDB for persistence

const client = new MongoLite(new BrowserSqliteAdapter(sqlJsDb));
await client.connect();
const users = client.collection('users');
await users.insertOne({ name: 'Alice', age: 30 });
console.log(await users.findOne({ name: 'Alice' }));
await client.close();
```

### Cloudflare Durable Objects

```typescript
import { DurableObject } from 'cloudflare:workers';
import { MongoLite, CloudflareDurableObjectAdapter } from '@semics-tech/mongolite/cloudflare';

export class MyDurableObject extends DurableObject {
  private client: MongoLite;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Pass ctx.storage.sql — no file path needed
    this.client = new MongoLite(new CloudflareDurableObjectAdapter(ctx.storage.sql));
    ctx.blockConcurrencyWhile(() => this.client.collection('users').ensureTable());
  }

  async fetch(request: Request) {
    const users = this.client.collection('users');
    await users.insertOne({ name: 'Alice', age: 30 });
    return Response.json(await users.findOne({ name: 'Alice' }));
  }
}
```

> See [docs/CLOUDFLARE.md](./docs/CLOUDFLARE.md) for the full guide, supported operations, and limitations, or run the [example Worker](./examples/cloudflare-durable-object).

## Syncing to MongoDB

Point MongoLite at an upstream MongoDB deployment and every insert, update and
delete is replicated to it. The local database becomes a local-first write layer
that converges upstream — through restarts, network outages and offline periods.

Requires the optional `mongodb` peer dependency (`npm install mongodb`).

```typescript
const client = new MongoLite('./app.sqlite');
await client.connect();

const sync = client.syncToMongo({
  connectionString: 'mongodb+srv://user:pass@cluster.example.com/app',
  collections: ['users', 'orders'], // Omit to replicate everything
});

await sync.start();

// Ordinary writes — replication happens in the background.
await client.collection('users').insertOne({ name: 'Alice', age: 30 });

await sync.stop({ flush: true }); // Push anything still queued on shutdown
```

Changes are captured by SQLite triggers into a durable outbox **inside the same
transaction as the write itself**, so a change is either committed locally _and_
queued for replication, or neither. A background worker coalesces the queue, applies
it upstream, and only then advances a persisted checkpoint — so an outage parks the
backlog rather than losing it, and a restart resumes exactly where it stopped.

Upstream is treated as the source of truth. Each push is a conditional write against
the version it last saw, and carries only the fields that actually changed, so a
concurrent edit by another writer is detected rather than silently overwritten.

Where the local instance cannot reach MongoDB directly, `syncToHttp` posts the same
operations to a remote API instead, and `@semics-tech/mongolite/server` applies them on
the far side:

```typescript
const sync = client.syncToHttp({
  baseUrl: 'https://api.example.com',
  database: 'app',
  getAuthHeaders: async () => ({ Authorization: `Bearer ${await getAccessToken()}` }),
});
```

The version predicates travel with each operation and conflicts come back in the
response, so the HTTP hop is pure transport — replication behaves the same either way.

> See [docs/SYNC.md](./docs/SYNC.md) for the full guide: syncing through an HTTP API,
> advanced authentication (X.509, mTLS, AWS IAM, Azure managed identity), filtering and
> reshaping documents, dead-letter handling, multiple upstreams, and custom sinks.

## Development

```bash
git clone https://github.com/semics-tech/mongolite.git
cd mongolite
npm install
npm test          # Run tests
npm run build     # Compile TypeScript
npm run lint      # Lint code
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a pull request.

## License

[MIT](./LICENSE)

---

MongoLite is an independent project, not affiliated with or endorsed by MongoDB, Inc. MongoDB is a trademark of MongoDB, Inc.
