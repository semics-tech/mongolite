# MongoLite on Cloudflare Durable Objects

A minimal Worker plus one SQLite-backed Durable Object that serves `insertOne`, `find` and
`aggregate` through MongoLite. See [docs/CLOUDFLARE.md](../../docs/CLOUDFLARE.md) for the full guide.

## Run it

```bash
npm install
npx wrangler dev
```

Then, in another terminal:

```bash
curl -X POST localhost:8787/notes -d '{"title":"ship it","tag":"work"}'
curl -X POST localhost:8787/notes -d '{"title":"milk","tag":"home"}'
curl 'localhost:8787/notes?tag=work'   # find
curl localhost:8787/stats              # aggregate: notes per tag
```

## Notes

- `wrangler.toml` enables `nodejs_compat` and declares the class under `new_sqlite_classes`.
- The table is created inside `ctx.blockConcurrencyWhile`, so no request sees a missing table.
- `$regex` queries are **not supported** on this adapter and throw. Use `$eq`, `$in`, range
  operators and the like instead.
