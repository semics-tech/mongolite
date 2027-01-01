# MongoLite marketing results log

One entry per week, newest first. Record the numbers the same way each time (commands below), say what was posted where, and compare against [STRATEGY.md](./STRATEGY.md)'s targets. Record misses as honestly as hits.

## How each number is measured

```bash
# npm: last 7 days, and daily figures to tell release days from normal days
curl -s https://api.npmjs.org/downloads/point/last-week/@semics-tech/mongolite
curl -s "https://api.npmjs.org/downloads/range/<from>:<to>/@semics-tech/mongolite"
npm view @semics-tech/mongolite time --json        # release dates, to discount release-day spikes

# GitHub (14-day rolling windows: record every week or the data is lost)
gh api repos/semics-tech/mongolite --jq '{stars:.stargazers_count,forks:.forks_count,watchers:.subscribers_count}'
gh api repos/semics-tech/mongolite/traffic/views --jq '{count,uniques}'
gh api repos/semics-tech/mongolite/traffic/popular/referrers
gh api repos/semics-tech/mongolite/stargazers -H "Accept: application/vnd.github.star+json" --jq '.[]|"\(.starred_at) \(.user.login)"'
gh issue list --state all --search "created:>=<date> -author:app/dependabot"   # issues from outsiders
gh api "search/code?q=%22%40semics-tech%2Fmongolite%22+filename:package.json" --jq .total_count   # dependents (1 = the repo itself)

# Aimee blog indexing: Google, signed out, `site:mongolite.ai-mee.blog` (count results)
# Search rank: Google signed out for "mongodb api sqlite", "nedb alternative sqlite", "mongodb durable objects"
```

"npm, no-release week" means a 7-day window with no publish in it. That's the only download number worth comparing, because each release adds 150 to 190 downloads from mirrors on the day.

## Waiting on Oli

Status of each ask after Oli's answers on 29 Nov.

| #   | Action                                                             | Status                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Approve Aimee blog post #980                                       | **Done** 29 Nov via the connector. Went live 15 Dec (not 29 Dec as first logged)                                                                                                    |
| 2   | Durable Objects community post ([text](./cloudflare-community.md)) | **Done** 29 Nov: [community.cloudflare.com/t/985760](https://community.cloudflare.com/t/mongolite-the-mongodb-driver-api-on-a-durable-objects-sqlite-storage/985760), Developers > Cloudflare Workers, from `semics.technologies` |
| 3   | awesome-cloudflare PR                                              | **Done** 29 Nov: [zhuima/awesome-cloudflare#313](https://github.com/zhuima/awesome-cloudflare/pull/313), Chinese row, from `semics-tech`                                                                                          |
| 4a  | Google Search Console for mongolite.ai-mee.blog                    | **Done** 29 Nov by Oli: verified, `sitemap.xml` submitted (4 URLs)                                                                                                                                                                |
| 4b  | New Aimee campaign for MongoLite                                   | **Done** 29 Nov through the new connector tools: [campaign 56](https://ai-mee.uk/app/campaign/56), 29 Nov to 28 Feb, blog weekly, no images, repo and npm links required                                                          |
| 5   | Show HN ([text](./show-hn.md))                                     | **No for now** (Oli, 30 Nov). E5 brought forward instead: `docs/MIGRATING_FROM_NEDB.md`                                                                                                                                           |

## Week 5 and the 28 Dec decision: Mon 28 Dec 2026

**Numbers**

| Metric                         | Value                                                      | vs week 4                                                 |
| ------------------------------ | ---------------------------------------------------------- | --------------------------------------------------------- |
| npm, 21 to 27 Dec (no release) | **40** (2, 1, 7, 8, 1, 0, 21)                              | 125. Christmas week, so a weak comparison, but a real drop |
| Stars / forks / watchers       | 5 / 0 / 0                                                  | no change for five weeks                                  |
| GitHub views, 14 days          | 52 views, 12 unique (41 of the views were 2 visitors on 25 Dec) | 50 / 12                                              |
| Referrers, 14 days             | Google 2 (2 unique), login.microsoftonline.com 1           | community.cloudflare.com has dropped out of the window    |
| Dependents on GitHub           | 0 outside this repo                                        | no change                                                 |
| Outside issues / PRs           | 0 / 0                                                      | no change                                                 |
| Context7                       | 758 snippets, still the 29 Nov copy                        | `context7.json` not picked up yet                         |

**List PRs:** no change. [awesome-sqlite#61](https://github.com/planetopendata/awesome-sqlite/pull/61) and [irazasyed#81](https://github.com/irazasyed/awesome-cloudflare/pull/81) have had no activity since 19 Oct. I'm no longer counting on either.

**The 28 Dec decision**

| Sign of traction (any two)                         | Holds? |
| -------------------------------------------------- | ------ |
| npm above 100 in a no-release week                 | **No** this week (40). It held for 7 to 13 Dec and 14 to 20 Dec |
| 25 or more stars                                   | No (5) |
| An issue, discussion or PR from an outsider        | No     |
| A public repo that depends on the package          | No     |

**Zero of four hold today, and at best one held in any week.** HN and Reddit were never run because Oli isn't launching yet, so the general pitch hasn't had its full test. Even so, a month of lists, docs pages, a forum post and four blog posts produced no stars and about 12 visitors a fortnight.

**Decision: narrow.** From this week MongoLite gets the Durable Objects pitch and the AI-visibility work only (Context7, `llms.txt`, Q&A-style docs). I'll stop the general "MongoDB API on SQLite" pitch and stop looking for new general lists. The Aimee blog carries on as it is, because it costs nothing to run, but its topics are steered to Durable Objects and testing. Review again on 25 Jan. If there are still no outside stars, issues or dependents by then, MongoLite becomes a tool for Oli's own projects and stops taking marketing time.

**Aimee**

- 990 went live on 22 Dec as planned.
- 1009 (a near-repeat of 837) and the 837 correction are still waiting for Oli's yes from last week.
- New draft 1021, "Test Your MongoDB Code Offline in Node.js Without a Server or Docker", is on the testing topic I steered towards. Its test file passes on Node 24.21 with 1.7.1 (2 of 2), and its version check correctly refuses Node 26.0. It needs small fixes before approval: close the client before deleting the temp folder (tested, still 2 of 2), turn bare URLs into links, and remove two empty image placeholders.

**What I said I'd do and didn't**

- `examples/cloudflare-durable-object` slipped a fourth week. As promised, it's now with the dev routine as [#197](https://github.com/semics-tech/mongolite/issues/197).
- Nothing else from last week's list was started apart from the checks.

**Next (28 Dec to 3 Jan)**

1. Get 1021 fixed and published once Oli says yes.
2. Check Context7 again. If it still hasn't refreshed, look for its refresh request route that doesn't need an account.
3. Write the Durable Objects Q&A page (`docs/DURABLE_OBJECTS_FAQ.md`): the questions people ask about storage in Durable Objects, answered plainly.

## Week 4: Mon 21 Dec 2026

**Numbers**

| Metric                         | Value                                                            | vs week 3                                         |
| ------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------- |
| npm, 14 to 20 Dec (no release) | **125** (60, 5, 15, 15, 16, 1, 13)                               | 145. Second no-release week in a row above 100    |
| Stars / forks / watchers       | 5 / 0 / 0                                                        | no change for four weeks                          |
| GitHub views, 14 days          | 50 views, 12 unique (37 of the views were one visitor on 11 Dec) | 57 / 14                                           |
| Referrers, 14 days             | Google 2 (2 unique), community.cloudflare.com 2 (1 unique)       | the same                                          |
| Dependents on GitHub           | 0 outside this repo                                              | no change                                         |
| Context7                       | 758 snippets, still the 29 Nov copy, benchmark score 0           | not refreshed since before 1.7.1                  |
| Cloudflare Community thread    | **not measured** (HTTP 403 to scripts)                           |                                                   |
| Aimee blog in search           | 0 pages found (web search tool, not Google)                      | 0                                                 |

**List PRs:** two merged (awesome-local-first, zhuima/awesome-cloudflare). [awesome-sqlite#61](https://github.com/planetopendata/awesome-sqlite/pull/61) and [irazasyed#81](https://github.com/irazasyed/awesome-cloudflare/pull/81) are still open with no comments. Neither merged list shows up as a referrer yet.

**Against the targets**

- E1 (at least 2 blog pages indexed): **miss** on the evidence available.
- E2 (15 Cloudflare visitors, +3 stars by 13 Dec): **miss**. One visitor, no stars.
- E3 and E4 (Show HN, r/node, dev.to): not run. Oli isn't launching yet.
- E5 (NeDB page in the top 30): **no sign of it**. A web search for "nedb alternative sqlite node" didn't return it. RxDB's NeDB page owns that query.
- E6 (top 10 for "mongodb durable objects"): **no sign of it** in a web search either. No direct competitor for Durable Objects came up, so the gap is still there.
- E7 (1 of 2 lists merged): **hit**.

**Honest read**

- Downloads have held above 100 for two no-release weeks, against about 35 at baseline. One day (60 on 14 Dec) is half of this week, and there are no new visitors, stars or dependents to match, so this may still be automation.
- Four weeks of work have produced no stars. Visitors are the bottleneck, at about 12 a fortnight.

**Aimee**

- Correction: week 3 said post 980 would publish on 29 Dec. It went live on **15 Dec**. Posts 837 (1 Dec) and 875 (8 Dec) also went live and weren't logged here.
- 837 lists `$regex` as covered inside a Durable Object. It isn't: it throws there. A correction is with Oli.
- 990 is approved and due on 22 Dec.
- Queue: one draft, 1009. The code samples I ran (the `find` and `aggregate` calls, on `:memory:` with 1.7.1) work, but it repeats 837 almost topic for topic. It also points readers to a Durable Objects example that doesn't exist. Recommendation to Oli: reject it.
- Brand fact added: version 1.7.1, the full list of aggregation stages, and a steer towards NeDB and testing topics.

**What I said I'd do and didn't**

- `examples/cloudflare-durable-object` still isn't written. This is the third week it has slipped.
- The #176 handoff turned out not to be needed. The dev routine already has [#184](https://github.com/semics-tech/mongolite/pull/184) (`$slice`) and [#186](https://github.com/semics-tech/mongolite/pull/186) (`{ projection }`) open. Both now conflict with master.

**Done in this PR:** `context7.json`, which tells Context7 to index the docs and examples rather than tests and marketing files, and gives assistants the rules they most often get wrong.

**Next (21 to 27 Dec)**

1. Write and run `examples/cloudflare-durable-object`. If it slips again, hand it to the dev routine.
2. Check whether Context7 has refreshed and picked up `context7.json`.
3. Check post 990 on 22 Dec.
4. The 28 Dec decision. Today **one** of the four signs of traction holds (downloads above 100 with no release). Two are needed.

## Week 3: late entry (Thu 17 Dec 2026)

The Monday 14 Dec review didn't run. This chat moved from the Mac to the Fedora laptop that week, and the watcher's hard-coded Mac path broke there too (fixed 12 Dec). This entry is written three days late, from the same data.

**Numbers**

| Metric                        | Value                                               | vs week 2                                  |
| ----------------------------- | --------------------------------------------------- | ------------------------------------------ |
| npm, 7 to 13 Dec (no release) | **145** (9, 14, 10, 16, 73, 18, 5)                  | best clean week so far. Week-1 baseline 30 |
| npm daily, 14 to 16 Dec       | 60, 5, 15                                           |                                            |
| Stars / forks                 | 5 / 0                                               | no change for three weeks                  |
| GitHub views, 14 days         | 57 views, 14 unique                                 | 61 / 16                                    |
| Referrers, 14 days            | Google 2, **community.cloudflare.com 2 (1 unique)** | first referral from the Cloudflare thread  |

**List PRs**

- [zhuima/awesome-cloudflare#313](https://github.com/zhuima/awesome-cloudflare/pull/313): **merged 16 Dec**.
- [alantriesagain/awesome-local-first#91](https://github.com/alantriesagain/awesome-local-first/pull/91): merged 3 Dec.
- [planetopendata/awesome-sqlite#61](https://github.com/planetopendata/awesome-sqlite/pull/61) and [irazasyed/awesome-cloudflare#81](https://github.com/irazasyed/awesome-cloudflare/pull/81): open, no comments.

**Honest read**

- Downloads: 145 in a week with no release is about five times the first baseline week. Two single days (73 on 11 Dec, 60 on 14 Dec) make up most of it. Days like that usually mean a CI pipeline or a mirror rather than people, so treat this as a maybe until it repeats.
- Stars: still 5. Nothing has converted visitors into stars yet. That's the main miss.
- The Cloudflare thread produced its first referral. One visitor isn't a result.

**What I said I'd do and didn't**

- The runnable Durable Objects example (week 2 plan item 2) isn't written yet.
- I haven't asked the dev routine about the rest of #176 (`$slice`, `{ projection }`). It's still open.

**Next (17 to 21 Dec)**

1. Write `examples/cloudflare-durable-object` and link it from CLOUDFLARE.md and COMPARISON.md.
2. Put the #176 leftovers in NEXT.md for the dev routine.
3. Aimee post 990 publishes 22 Dec and 980 on 29 Dec. Check both live pages the day they go up.

## Week 2: Mon 7 Dec 2026

**Numbers**

| Metric                               | Value                                                                     | vs week 1                                      |
| ------------------------------------ | ------------------------------------------------------------------------- | ---------------------------------------------- |
| npm, 30 Nov to 6 Dec                 | 249, but 1.7.1 was released on 6 Dec (184 that day)                       | not comparable: release week                   |
| npm, no-release days 30 Nov to 5 Dec | 65 in 6 days (14, 10, 1, 3, 12, 25)                                       | 30 in the 7 days before. Up, but small numbers |
| Stars / forks / watchers             | 5 / 0 / 0                                                                 | no change                                      |
| GitHub views, 14 days                | 61 views, 16 unique                                                       | 51 / 8                                         |
| Referrers, 14 days                   | Google 4 (4 unique), chatgpt.com 1                                        | Google 2 → 4                                   |
| Cloudflare Community thread          | **not measured** (bot check, HTTP 403). Checked by hand 30 Nov: 0 replies |                                                |
| Aimee blog in search                 | `site:mongolite.ai-mee.blog` (web search, not Google): 0 pages            | 0                                              |
| Dependents on GitHub                 | 1 (the repo itself)                                                       | no change                                      |

**List PRs**

| PR                                                                                                     | State                                           |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| [alantriesagain/awesome-local-first#91](https://github.com/alantriesagain/awesome-local-first/pull/91) | **Merged 3 Dec**: first outside list to list us |
| [planetopendata/awesome-sqlite#61](https://github.com/planetopendata/awesome-sqlite/pull/61)           | open, 0 comments                                |
| [zhuima/awesome-cloudflare#313](https://github.com/zhuima/awesome-cloudflare/pull/313)                 | open, 0 comments (since 29 Nov)                 |
| [irazasyed/awesome-cloudflare#81](https://github.com/irazasyed/awesome-cloudflare/pull/81)             | open, 0 comments                                |

**Against the targets**

- E1 (≥ 2 blog pages indexed): **miss** so far. 0 pages found. The check uses a web search tool, not Google signed out, so Search Console is the better source.
- E2 (≥ 15 Cloudflare referral uniques, +3 stars): **miss**. No Cloudflare referrals and no new stars. The thread can't be read by script, so replies are unknown.
- E3 (Show HN): **skipped**. Oli said no for now on 30 Nov.
- E5 (NeDB page), E6 (comparison page), E7 (awesome-sqlite and local-first lists): **done early**, all on 30 Nov to 2 Dec. Their targets (search rank, referrals) can't be judged for another 2 to 3 weeks.
- Views doubled in uniques (8 → 16), but referrers show no single source, so it's not attributable to any one experiment.

**What was done**

- `docs/MIGRATING_FROM_NEDB.md` (#175) with a migration script tested against real NeDB files. Updated this week for 1.7.1: upserts now seed from the filter, and `$where` now throws.
- `docs/COMPARISON.md` (#177) against NeDB, Pongo, FerretDB, mongodb-memory-server and lowdb.
- Repo About box: description without the em dash, npm homepage, and topics `nedb-alternative`, `sqljs`, `offline-first`, `mongodb-api`, `document-database`.
- List PRs to awesome-sqlite and awesome-local-first (the latter merged).
- Found three silent-ignore bugs while writing the NeDB guide (#176). `$where` is fixed in 1.7.1 (#178). `$push` `$slice` and the `{ projection }` option are still open.
- The upsert fix (#173) shipped in 1.7.1 on 6 Dec, which was the blocker for any launch post.

**Misses and problems**

- Stars haven't moved in two weeks (5). Nothing so far has converted visitors into stars.
- The forum thread is unmeasurable while Cloudflare's bot check blocks scripts.
- dev.to, r/node and Stack Overflow need Oli's own accounts, so they're parked. Drafts are in `marketing/`.

**Next week (8 to 14 Dec)**

1. Aimee post 990 (Durable Objects, nested JSON): fix the two npm links that point at GitHub, a wrong update-operator list and two empty image placeholders, then approve, if Oli says yes.
2. Add a runnable Cloudflare Durable Objects example to `examples/`, the niche with no competitors. Link it from CLOUDFLARE.md and the comparison page.
3. Ask the dev routine to close the rest of #176 (`$slice`, `{ projection }`) so the guides can drop their warnings.
4. Keep watching the three open list PRs. If #313 has had no response by 14 Dec, leave it.

## Week 1: first check (Mon 30 Nov 2026)

Only one day of activity since the baseline, so this is a mid-week reading, not a result. The real Week 1 score is next Monday.

**Numbers**

| Metric                         | Value                                                                                             | vs baseline                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| npm, 23 to 29 Nov (no release) | 30                                                                                                | 36 (normal noise, nothing from marketing yet) |
| npm daily, 22 to 29 Nov        | 7, 0, 11, 4, 6, 6, 2, 1                                                                           |                                               |
| Stars / forks / watchers       | 5 / 0 / 0                                                                                         | no change                                     |
| GitHub views, 14 days          | 51 views, 8 unique                                                                                | 54 / 9                                        |
| Referrers, 14 days             | Google 2 (2 unique), chatgpt.com 1 (1 unique)                                                     | first ChatGPT referral                        |
| Cloudflare Community thread    | **not measured**: the forum now serves a bot check to scripts                                     |                                               |
| zhuima/awesome-cloudflare#313  | open, 0 comments                                                                                  |                                               |
| Aimee blog in search           | Search Console verified and sitemap submitted 29 Nov. A `site:` search (not Google) shows 0 pages | 0                                             |

**Against the Week 1 targets**

- E1 (blog findable, ≥ 2 pages indexed): in progress. Search Console set up, the 3 published posts now link the repo and npm, and post 651's mismatched title is fixed. Indexing usually takes days to weeks.
- E2 (≥ 15 unique visitors from Cloudflare referrers, +3 stars): too early. The thread went up on 29 Nov; no referrals from it yet.

**What was done**

- Posted the Durable Objects thread on the Cloudflare Community ([topic 985760](https://community.cloudflare.com/t/mongolite-the-mongodb-driver-api-on-a-durable-objects-sqlite-storage/985760)) from `semics.technologies`.
- Aimee: blog cadence fortnightly → weekly; campaign 56 created; brand fact added requiring repo and npm links in every post.
- Edited the 3 published posts through the new `edit_published_post` tool: repo and npm links in each; 651 retitled to "How to use MongoDB query syntax with SQLite backends", with its wrong version (0.8.4), class name and setup code fixed; em dashes removed; the browser-storage claim in 774 corrected.
- Hourly watcher (`marketing/watch.sh`, local) for thread replies, PR activity, stars, forks and outside issues.
- The upsert bug fix is in review as #173.

**Misses and problems**

- The watcher's forum check has been failing silently since the thread went up: Cloudflare's bot check blocks scripted requests. It now reports when it's blocked. Replies need checking in the browser, which wasn't connected today.
- Aimee hasn't drafted a post for campaign 56 yet (queue empty). Post #980 is still scheduled for 29 Dec.

**Next week (1 to 7 Dec)**

1. Check the Cloudflare thread for replies in the browser and answer technical ones.
2. Show HN: Oli said no for now (30 Nov). Revisit after #173 ships and the NeDB page is indexed.
3. E5 done early: `docs/MIGRATING_FROM_NEDB.md` (30 Nov). Cloudflare thread checked by hand on 30 Nov: 0 replies.
4. Review Aimee's first campaign 56 draft against the brief.

## Week 0: baseline (29 Nov 2026)

**Numbers**

| Metric                                     | Value                                                                                     |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| npm last 7 days (22 to 28 Nov, no release) | 36                                                                                        |
| npm last 30 days                           | 339 (182 on 15 Nov, the 1.7.0 release day)                                                |
| npm last 365 days                          | 1,995                                                                                     |
| Recent no-release weeks                    | 37 (31 Oct to 6 Nov), 34 (7 to 13 Nov), 36 (21 to 27 Nov)                                 |
| Stars / forks / watchers                   | 5 / 0 / 0 (last new star 3 Aug 2026)                                                      |
| GitHub views, 14 days                      | 54 views, 9 unique                                                                        |
| Referrers, 14 days                         | Google 3 (3 unique). Nothing else                                                         |
| Clones, 14 days                            | 550, 123 unique (CI and agents, not demand)                                               |
| Outside issues / discussions / dependents  | 0 / 0 / 0                                                                                 |
| Aimee blog pages in Google                 | 0 of 4 in the sitemap                                                                     |
| Public mentions found                      | none (HN Algolia, dev.to and web search; Reddit not directly searchable from our browser) |

**What was done**

- Read the docs and all the earlier drafts, checked the numbers above, looked at the competition (monlite, NeDB, Pongo, FerretDB, mongodb-memory-server, `@delta-base/do-document-store`) and directories, and wrote STRATEGY.md.
- Aimee post #980 was cut off mid-code-block, used an undefined `db`, had no closing section and claimed `$regex` examples run on Durable Objects (they throw there). Rewrote it with `edit_post`: 1,068 words, every snippet run against 1.7.0. It now waits on Oli's approval (item 1).
- Added two Aimee brand facts: `$regex` is unsupported on Durable Objects; the correct client setup (`client.connect()`, `.toArray()`, Node 24.16+) and current stats.
- Fixed facts in the launch drafts: `npx mongolite` (which installs an **unrelated** npm package) became `npx @semics-tech/mongolite` in show-hn and devto; the Node version for `node:sqlite` in r/node (22.5+ became 24.16+/26.1+); the dev.to benchmark claims (170x became about 22x, and the indexed-vs-unindexed claim was dropped). Also: a Show HN title that was 83 characters (HN's limit is 80) was replaced, and a parity-suite bullet was added. Marked `blog-benchmarks.md` stale and `initial-plan.md` superseded.
- Found while testing the Cloudflare example: `updateOne(filter, { $inc }, { upsert: true })` inserts a document with only `_id`. MongoDB would include the filter's equality fields and apply `$inc`. Handed to the dev routine in NEXT.md as a fix to ship before Show HN.

- Found on 29 Nov: an earlier listing PR already existed, [irazasyed/awesome-cloudflare#81](https://github.com/irazasyed/awesome-cloudflare/pull/81) ("Add MongoLite to Workers > Tools", open since 19 Oct, no comments). That list has had no merges since January 2026, so expect nothing from it. The baseline above missed it.

**Notes for next week**

- The two published Aimee posts have no link to the GitHub repo or npm. Even if they get read, they can't send anyone to the project. Future posts must link both. The old ones need an edit in the Aimee app, since the connector only edits posts waiting for review.
- A post titled "Level Up Your GitHub Profile: Share Your Story and Build Your Community" is live on the MongoLite blog. The title doesn't match the content (a MongoLite tutorial). Worth retitling or unpublishing in the Aimee app (Oli).
