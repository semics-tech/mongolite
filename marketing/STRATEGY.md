# MongoLite marketing strategy

_Written 2026-11-29. Owner: the marketing chat. Results go in [RESULTS.md](./RESULTS.md) every week._

The question this plan answers: **can MongoLite get traction?** "Traction" here means people who aren't us finding it, trying it and coming back. The plan runs four cheap experiments, each with a number we can check, so that by 28 December we know which pitch and which channel (if any) pull.

## 1. Baseline (29 Nov 2026)

How these were measured is in [RESULTS.md](./RESULTS.md#how-each-number-is-measured), so later weeks can be compared like for like.

| Metric                                            | Today                               | Notes                                                                                     |
| ------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| npm downloads, last 7 days                        | 36                                  | 22 to 28 Nov, a week with no release                                                      |
| npm downloads, last 30 days                       | 339                                 | 182 of them on 15 Nov, the 1.7.0 release day                                              |
| npm downloads, last 365 days                      | 1,995                               | package first published 3 Aug 2026                                                        |
| npm "floor" in weeks with no release              | ~35/week                            | mirrors, scanners and CI produce some of this, so treat it as noise, not users            |
| GitHub stars                                      | 5                                   | one is the org's own; the last new star was 3 Aug 2026                                    |
| GitHub forks / watchers                           | 0 / 0                               |                                                                                           |
| GitHub views, last 14 days                        | 54 views, 9 unique visitors         |                                                                                           |
| GitHub referrers, last 14 days                    | Google: 3 visits, 3 unique          | no other referrer at all                                                                  |
| GitHub clones, last 14 days                       | 550, 123 unique                     | almost all CI and our own agents, so this is not a demand signal                          |
| Open issues / discussions from outsiders          | 0 / 0                               | Discussions is on but empty                                                               |
| Public repos depending on it (GitHub code search) | 0                                   | only the repo itself                                                                      |
| Public mentions (HN, dev.to, Reddit, newsletters) | none found                          | HN Algolia and dev.to checked; Reddit blocked our browser, so only checked via web search |
| Aimee blog (mongolite.ai-mee.blog)                | 3 posts live, **0 pages in Google** | robots and sitemap are fine; nothing links to it, and its posts don't link to the repo    |
| Google, "mongodb api sqlite node"                 | repo is result #1                   | a signed-in Chrome search, so possibly personalised; recheck signed out                   |

**Honest reading:** today nobody outside the project is using MongoLite in a way we can see. Every download spike (150 to 190 in a day) falls on a release day, which is what registry mirrors and scanners do. Below that sits about 35 a week that we can't tell apart from bots. Nobody has starred it since August. That isn't a verdict on the product: the launch drafts in this folder were written but **never posted**, so nobody has been told about it yet. The next four weeks are the first real test.

## 2. Who it's for

In order of how well MongoLite fits them and how reachable they are:

1. **Cloudflare Durable Objects developers who want documents, not hand-written SQL.** Every SQLite-backed Durable Object has a private SQLite database (`ctx.storage.sql`), but only through a SQL API. A web search found one other Mongo-style option for Durable Objects (`@delta-base/do-document-store`, about 41 downloads). MongoLite adds the driver API, transactions (an undo-log emulation) and change streams. It's a small audience, but there's almost nothing else for it, and it gathers in a few places (the Cloudflare Discord, community.cloudflare.com, r/CloudFlare, awesome-cloudflare).
2. **Node developers whose code already speaks the MongoDB driver** and want an embedded, offline or local mode: CLIs, desktop/Electron apps, small single-box services, or a persistent local cache in front of Atlas that syncs back (Oli's own origin story, and `syncToMongo` exists for it).
3. **NeDB users.** `nedb` (62,858 a week) and its fork `@seald-io/nedb` (158,344 a week) are still downloaded about 220k times a week. Their users already write Mongo-style queries, and the original NeDB is unmaintained. MongoLite gives them SQLite durability, indexes and aggregation. This is the biggest group that's already used to the query style, and the best search opportunity ("nedb alternative").
4. **Later, and only if the product gap is closed: test suites using `mongodb-memory-server`** (2,863,850 a week). That package downloads and runs a real `mongod`. An in-process `':memory:'` MongoLite could be much faster for unit tests, **but MongoLite isn't a drop-in today**: there's no `MongoClient`/`db()` shape and only a subset of operators. Don't market this until a `MongoClient`-compatible shim exists (logged in NEXT.md Ideas for the dev routine).

**Not for:** anyone who needs a server, replica sets, sharding or multi-writer access across machines; people who want a Prisma-style API (monlite); teams that already run Postgres and want Mongo on it (Pongo, FerretDB).

## 3. Positioning

**One line:** _The MongoDB driver API, embedded on SQLite, checked against real MongoDB._

The three proof points to lead with, in this order, because each is checkable and none of the alternatives has all three:

1. **It's the real driver API**: `insertOne`, `find().toArray()`, `$set`, `$elemMatch`, `aggregate`, `startSession().withTransaction`, `watch()`. Code you'd write against `mongodb` reads the same, so there's no new query language to learn.
2. **It's checked against real MongoDB**: the parity suite runs the same scenarios against MongoLite and MongoDB 7.0 on every PR, and [COMPATIBILITY.md](../docs/COMPATIBILITY.md) lists every operator as supported, partial or unsupported. Unknown stages throw instead of quietly returning wrong results. This answers the first question HN and Reddit will ask ("how compatible is it really?").
3. **The same code runs in four places**: a SQLite file, `:memory:`, the browser (sql.js) and Cloudflare Durable Objects. The Durable Objects support is the part nobody else has.

Supporting points: `syncToMongo`/`syncToHttp` with a transactional outbox (the local-first cache story), no native addon on Node 24.16+, ESM and CJS, strict TypeScript with no `any` in the public typings.

**Against the alternatives** (what we say when someone asks "why not X?"):

| Alternative                      |       Weekly npm | What it is                                                                                                                     | Our honest line                                                                                                                                                                                      |
| -------------------------------- | ---------------: | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| monlite (`@monlite/core`)        |              106 | Embedded doc DB on SQLite with a **Prisma-style** API (`findMany({ where })`), plus FTS, vectors, queue, cron, Postgres engine | Much broader, and pitched at AI-agent backends. If your code already uses the MongoDB driver, MongoLite keeps it as is; monlite asks you to learn a new API. monlite has no Durable Objects adapter. |
| NeDB / `@seald-io/nedb`          | 62,858 / 158,344 | In-memory store with an append-only file and Mongo-like queries                                                                | SQLite durability, real indexes, aggregation, transactions and an actively maintained codebase. Migration effort is real (different client API), so a migration guide is needed.                     |
| mongodb-memory-server            |        2,863,850 | Downloads and runs a real `mongod` for tests                                                                                   | Exact behaviour, because it _is_ MongoDB. We only compete on speed and no binary download, and only once a drop-in shim exists.                                                                      |
| FerretDB                         |         (server) | Mongo wire protocol server on Postgres/SQLite                                                                                  | Still a server process to run. MongoLite is a library inside your process.                                                                                                                           |
| Pongo (`@event-driven-io/pongo`) |          111,917 | Mongo API on PostgreSQL                                                                                                        | Needs Postgres. MongoLite needs nothing.                                                                                                                                                             |
| lowdb / raw SQLite               |       2.1M / n/a | JSON file / SQL                                                                                                                | No query language / you write the document layer yourself.                                                                                                                                           |
| RxDB, PouchDB                    |  127,178 / 5,216 | Reactive / CouchDB-sync local DBs                                                                                              | Different query languages (Mango) and a sync model built for browsers.                                                                                                                               |

**Headwinds to plan around:**

- **The name is crowded.** "mongolite" in search means the R MongoDB client first. `npx mongolite` installs an unrelated npm package. monlite is one letter away. Always write `@semics-tech/mongolite` in full, and pair "MongoLite" with "SQLite" or "Node" in every title.
- **5 stars is weak social proof.** Lead with the parity suite and honest limitations instead.
- **Node 24.16+** is needed for the no-addon default. Say that `better-sqlite3` covers older Node in the same breath.
- **It's a subset of MongoDB.** Say so first, then link COMPATIBILITY.md. HN rewards that and punishes hype.

## 4. Channels worth trying

Ranked by expected value for effort. Everything that publishes or speaks for Oli needs his yes in chat first (see the ask in RESULTS.md).

| Channel                                                                                       | Why it might work                                                                                                                                                                     | Cost                                                | Risk / note                                                                                                                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Show HN**                                                                                   | The idea has history there: "Mongita is to MongoDB as SQLite is to SQL" got 126 points (2021), "MongoDB Protocol for SQLite" (FerretDB) 147 (2023). Same idea, Python, 2025: 1 point. | Oli's account, about 2 hours of replying on the day | High variance, and it only works once. Do it once the README, examples and Durable Objects story are tight.                                    |
| **Cloudflare community** (Discord `#durable-objects`, community.cloudflare.com, r/CloudFlare) | The most closely matched audience, with almost nothing else on offer                                                                                                                  | One post plus answering questions                   | Must read as "here's a library for X", not an ad. Mention the `$regex` limit on Durable Objects.                                               |
| **awesome-cloudflare** (zhuima, 15.6k stars)                                                  | Merges outside PRs often (8 merged 6 to 18 Nov), and other database tools are listed                                                                                                  | One PR                                              | Chinese-language list. The entry text is drafted in Chinese.                                                                                   |
| **Reddit** r/node, r/sqlite, r/typescript, r/CloudFlare                                       | Drafts already exist, one per subreddit                                                                                                                                               | Oli's account, spaced a week apart                  | Self-promotion rules. Post one subreddit at a time, and only after HN shows what questions come up.                                            |
| **dev.to origin story**                                                                       | A long-form, linkable post that ranks on Google, with canonical_url set to the repo                                                                                                   | Oli's account                                       | Draft exists, with facts fixed.                                                                                                                |
| **SEO comparison pages in the repo's `docs/`**                                                | GitHub pages already rank, while the Aimee blog has 0 indexed pages. Targets: "nedb alternative", "mongodb cloudflare durable objects", "mongodb api sqlite"                          | Docs PRs, no posting needed                         | Slow, so check rank changes weekly from week 3.                                                                                                |
| **Aimee blog**                                                                                | Steady fortnightly long-tail posts                                                                                                                                                    | Free; needs review                                  | 0 pages indexed and no links to the repo. Fix discoverability first (experiment E1) or it's writing into a void.                               |
| **Docs examples**                                                                             | A runnable `examples/cloudflare-durable-object/` worker turns visitors into users                                                                                                     | Dev routine                                         | Logged as an idea in NEXT.md.                                                                                                                  |
| **Newsletters** (Node Weekly, JavaScript Weekly by Cooperpress)                               | Exactly the right audience                                                                                                                                                            | An email from Oli                                   | No public submission form found. Only worth it after an HN or Reddit post creates something to point at.                                       |
| awesome-local-first, awesome-sqlite, awesome-durable-objects                                  | Permanent backlinks                                                                                                                                                                   | One PR each                                         | Low odds: the first two have unmerged PR backlogs going back to Oct/Nov, and the third hasn't been touched since mid-2025. Week 4 filler only. |
| Product Hunt, Stack Overflow                                                                  |                                                                                                                                                                                       |                                                     | Skip for now: Product Hunt suits apps, not libraries. Only answer Stack Overflow questions that already exist, as they turn up.                |

## 5. Four-week plan (30 Nov to 27 Dec 2026)

Each experiment has one main metric and a target. A target missed is a result, not a failure: write it in RESULTS.md and use it to choose what to do next.

### Week 1 (30 Nov to 6 Dec): fix the leaks, then the Durable Objects niche

| #   | Experiment                                                                                                                                                                                               | Metric                                                                                  | Target by 13 Dec                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------- |
| E1  | **Make the Aimee blog findable.** Approve the fixed post #980; add a "Blog" link to the README (dev routine); have each future post link the repo and npm; Oli submits the blog to Google Search Console | Pages from `site:mongolite.ai-mee.blog` in Google                                       | ≥ 2 indexed (today 0)                               |
| E2  | **Durable Objects community post** (Cloudflare Discord or community forum, Oli picks one) plus the **awesome-cloudflare PR**                                                                             | GitHub referrers from discord.com, community.cloudflare.com or github.com/zhuima; stars | ≥ 15 unique visitors from those referrers, +3 stars |

### Week 2 (7 to 13 Dec): Show HN

| #   | Experiment                                                                                                      | Metric                                   | Target                                                      |
| --- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------- |
| E3  | **Show HN** on Tue 8 Dec around 14:00 UK time, with the fixed `show-hn.md`. Oli replies to comments for 2 hours | HN points; 14-day unique visitors; stars | ≥ 30 points, ≥ 300 unique visitors, +20 stars within 7 days |

What would change the plan: under 10 points means the general "Mongo API on SQLite" pitch doesn't pull, so weeks 3 and 4 go all in on the Durable Objects niche and NeDB search instead of more general launches. Over 50 points means Reddit and the newsletters go out in week 3 while there's momentum.

### Week 3 (14 to 20 Dec): Reddit, dev.to and the first search page

| #   | Experiment                                                                                                           | Metric                                                                                                 | Target                                                                           |
| --- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| E4  | **r/node** post (fixed draft) and the **dev.to origin story**, three days apart                                      | Reddit upvotes and comments; dev.to views (Oli's dashboard); reddit.com and dev.to as GitHub referrers | r/node ≥ 20 upvotes; dev.to ≥ 300 views; ≥ 50 unique visitors from both together |
| E5  | **"NeDB alternative" migration page** (`docs/MIGRATING_FROM_NEDB.md`, a docs PR, side by side NeDB → MongoLite code) | Google rank for "nedb alternative sqlite" (checked weekly, signed out)                                 | Indexed, and in the top 30 by 27 Dec                                             |

### Week 4 (21 to 27 Dec): evergreen work over the holidays, then decide

Developer attention drops over Christmas, so no launches this week.

| #   | Experiment                                                                                                                                                                                        | Metric                                                             | Target                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------- |
| E6  | **Comparison page** `docs/COMPARISON.md` (MongoLite vs monlite, NeDB, Pongo, FerretDB, mongodb-memory-server, using the table above) plus an Aimee blog brief on Durable Objects that links to it | Google rank for "mongodb durable objects" and "mongodb api sqlite" | Repo or docs page in the top 10 for "mongodb durable objects" |
| E7  | awesome-sqlite and awesome-local-first PRs (low odds; recorded so we know)                                                                                                                        | Merged or not                                                      | 1 of 2 merged by 31 Jan                                       |

### The decision on 28 Dec

Compare against the baseline above. **Signs of traction** (any two):

- npm downloads above 100 in a week **with no release**
- 25 or more GitHub stars in total
- at least one issue, discussion or PR from someone outside the project
- a public repo that depends on `@semics-tech/mongolite`

If two or more hold, keep going: more Reddit, newsletters, the `MongoClient` shim and the test-double pitch. If none move after HN, Reddit and the Cloudflare post, the general pitch isn't pulling. Then either narrow to Durable Objects only, or treat MongoLite as a tool for Oli's own projects and stop spending marketing time on it. RESULTS.md will say which.

**Outcome (28 Dec 2026):** none of the four signs held that week, and at most one held in any week. Narrowed to the Durable Objects pitch and AI visibility, with a final check on 25 Jan 2027. See [RESULTS.md](./RESULTS.md).

## 6. How Aimee fits in

- Aimee writes the MongoLite **blog** fortnightly (the only channel enabled). Its "MongoLite Always-On Campaign" **ends 3 Dec 2026**. Running out of campaign may stop new drafts. Starting another campaign is an Aimee app setting, so it's Oli's to do (this chat doesn't change account settings).
- The connector can review, edit, send back and add facts, but **can't brief a new post**. Topic steering goes through facts (`add_brand_fact`) and, for a specific post, `request_changes`. Topics to push next: Durable Objects with MongoLite, NeDB → MongoLite, "how compatible is it" (the parity suite).
- Review rule for every draft: run the code, check claims against README/COMPATIBILITY.md, make sure it links the repo and npm, no em dashes, British English. Fix with `edit_post`; send back only when the idea is wrong.
- 29 Nov: post #980 was cut off mid-code-block and used an undefined `db`. Fixed with `edit_post` (all snippets run against 1.7.0) and waiting on Oli's approval. Two facts added: `$regex` is unsupported on Durable Objects, plus the correct client setup and current stats.
