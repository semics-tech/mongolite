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

| #   | Action                                                             | Status                                                                                                                                                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Approve Aimee blog post #980                                       | **Done** 29 Nov via the connector. Aimee scheduled it for **29 Dec 09:00**; bringing it forward is an Aimee app change for Oli                                                                                                                                                                                                                            |
| 2   | Durable Objects community post ([text](./cloudflare-community.md)) | **Blocked.** Oli had no Cloudflare Community account; signing in through Cloudflare SSO created one, and it waits on an activation email to oliver@semics.co.uk. Not posted. Oli to decide: activate and post there, or use Discord / r/CloudFlare instead                                                                                                |
| 3   | awesome-cloudflare PR                                              | **Done** 29 Nov: [zhuima/awesome-cloudflare#313](https://github.com/zhuima/awesome-cloudflare/pull/313), Chinese row, from `semics-tech`                                                                                                                                                                                                                  |
| 4a  | Google Search Console for mongolite.ai-mee.blog                    | **Half done.** Property `https://mongolite.ai-mee.blog/` added under oliver@semics.co.uk, unverified. To finish: in Aimee (signed in as Oli), Hosted Blog card, Verification token `42d967683e0c77e7`, save; then Verify in Search Console (HTML file method) and submit `sitemap.xml`. Chrome's Aimee session is someone else's account, so this stopped |
| 4b  | New Aimee campaign for MongoLite (current one ends 3 Dec)          | **Blocked** for the same reason as 4a                                                                                                                                                                                                                                                                                                                     |
| 5   | Show HN ([text](./show-hn.md))                                     | Oli is unsure. Explained in chat; parked until he decides. Not before the upsert fix ships                                                                                                                                                                                                                                                                |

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
