# NEXT

The project's working memory. `/next` reads it first and updates it last, every run. Keep it short: move finished items to Done and prune Done to the last 10.

## Now

## Next
(empty; the upsert fix is built, see Waiting on Oli)

## Monitor
- Cloudflare transactions (1.7.0) not covered by tests: recovery after a real eviction mid-transaction, and concurrent requests during an open transaction.
- Watch-only merge gate (`autopilot-gate.yml`): it comments on `claude/autopilot-*` PRs and never merges. Merging rules are unchanged. Leave its workflow, script and `REVIEW.md` alone.
- package.json `overrides` (minimatch ^11, glob ^15, and mongodb ^7.10 under mongodb-memory-server-core, which pins ~7.5.0 with critical advisories) are only for the dev toolchain (c8, eslint). Drop them once c8/test-exclude ship fixed ranges: `npm view test-exclude dependencies` (checked 2026-11-27: test-exclude 8.0.0 still pins glob ^13 / minimatch ^10.2.2; without overrides `npm audit` shows 4 moderate)
- CI on master: `gh run list --branch master --workflow ci.yml -L 3`
- Open PRs and their checks: `gh pr list` then `gh pr checks <n>`
- New issues: `gh issue list --search "created:>YYYY-MM-DD"` (security-audit.yml opens "Security Vulnerability Found in Dependencies" issues)
- Prod deps clean: `npm audit --omit=dev` (0 vulns on 2026-11-02); full `npm audit` 0 since the overrides on 2026-11-03
- Dependabot update jobs: `gh run list --workflow "Dependabot Updates" -L 5`

## Ideas
- From marketing (STRATEGY.md), for the dev routine to weigh:
  - Set the repo's homepage field to the blog (needs Oli; repo settings). README now links the blog (2026-12-03).
  - A `MongoClient`-compatible shim (`new MongoClient(uri).db(name).collection(x)`) so `':memory:'` can stand in for mongodb-memory-server (2.86M downloads a week) in unit tests. Marketing will only pitch the test-double angle once this exists.

## Waiting on Oli
- Merge gate trial: after about 5 agent PRs plus one deliberately bad test change, Oli decides whether the gate may merge low-risk PRs. It only comments until then. Recommendation: let it merge docs/test/chore-only PRs first, once the trial is done.

- Node 22 in CI: the PA (2026-11-23, no new words from Oli) says the Node 22 required check is gone from the ruleset and asks to drop 22.x from ci.yml. That contradicts Oli's 2026-11-07 rule, so left as is. Decision: drop 22.x? Recommendation: yes if the ruleset now requires only 24.x and 26.x, but Oli should say so (also the README's better-sqlite3/Node 22 claim would need a look).

- Dependabot #196 (bson 8 and mongodb 8, production deps): CI green but left open. bson 8 rejects bson 7 ObjectIds, which breaks users on mongodb 7 (peer `>=6`) and needs a breaking release. Decision: hold, or ignore the major in dependabot.yml? Recommendation: hold.

- Issue #200: users expect `cursor.next()`/`for await` (documented but never implemented). Implementing is a releasing `feat`; docs now say it's missing. Decision: build it? Recommendation: yes, small.

## Rules from Oli
- 2026-11-15: be more autonomous. Merge PRs myself (feat and releasing ones included) once every real check passes and I've verified them; report after. Overrides the gate's round-limit stop for merging.
- 2026-11-07: every PR body needs filled-in `## Testing`, `## Risk` and `## How to revert` sections. Testing shows the commands you ran and their results, not just "tests pass". Before opening a PR, re-read the whole diff as if someone else wrote it. Keep PRs small. If the gate's reviews ask for changes three times, stop, say why in Waiting on Oli and leave the PR open.
- 2026-11-07: keep Node 22, 24 and 26 compatibility. Do not drop 22.x from ci.yml.
- 2026-11-02: I may merge Dependabot PRs once every real check passes (the `auto-merge` job's "unstable status" failure is harmless). Majors get a breaking-change review first.
- All changes go through an `autopilot/*` branch and PR; never push to master directly (protection is bypassable by this token).

## Done
- 2027-01-01: Oli approved releasing #184 (`$push` `$slice`) and #186 (`{ projection }`) on the board; the PA resolved the conflicts and merged them. They finish issue #176
- 2027-01-01: when blocked (a): glob override ^14 -> ^15.0.21 fixes 2 new moderate dev-only glob advisories; npm audit 0; tests, coverage check, lint pass
- 2026-12-31: docs/API.md no longer lists the missing `FindCursor.next()` (issue #200 left open: implementing `next()`/`for await` is a `feat`, see Waiting on Oli)
- 2026-12-29: `{ projection, sort, skip, limit }` driver-style options for find/findOne (PR #186, `feat:`, left for Oli)
- 2026-12-29: runnable `examples/cloudflare-durable-object/` (issue #197), linked from README and docs/CLOUDFLARE.md; not run under `wrangler dev` here, typechecked only
- 2026-12-27: when blocked (c): lockfile refresh (typescript-eslint 8.77, mongodb-memory-server 12.1); npm audit 0; #184/#186 still wait for Oli
- 2026-12-17: when blocked (c): lockfile refresh (typescript-eslint 8.76, eslint 10.17, bson 7.4, mongodb 7.10.1, prettier 3.10.3, tsx); npm audit 0; #184/#186 still wait for Oli
- 2026-12-09: when blocked (a): override mongodb ^7.10 under mongodb-memory-server-core fixes 3 critical dev-only advisories; npm audit 0
- 2026-12-05: when blocked (b/c): lockfile bump minimatch 11.0.10 fixes new low dev-only advisory; npm audit 0; #173/#178 still wait for Oli
- 2026-12-04: when blocked (c): lockfile refresh (mongodb 7.10, prettier 3.10.2, cross-spawn 7.0.7 fixes a new critical dev-only advisory); npm audit 0
- 2026-12-03: promoted Idea: README Documentation table links the blog (package.json description already matched the README); health check clean
- 2026-12-02: when blocked (e): NEXT.md tidied; #173 and #178 listed as single decisions in Waiting on Oli; health check clean
- 2026-11-30: upsert now seeds from filter equality fields and applies $inc/$setOnInsert etc. (PR open, parity scenarios added)
- 2026-11-29: when blocked (e): pruned Done to 10 entries; health check clean (master CI green, no PRs or issues)
