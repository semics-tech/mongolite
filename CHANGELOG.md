# [1.9.0](https://github.com/semics-tech/mongolite/compare/v1.8.0...v1.9.0) (2027-01-01)


### Features

* accept driver-style { projection } option in find and findOne ([#186](https://github.com/semics-tech/mongolite/issues/186)) ([1a6366f](https://github.com/semics-tech/mongolite/commit/1a6366f750a894fc6c2f7f12461efd5ad6bf69d5))

# [1.8.0](https://github.com/semics-tech/mongolite/compare/v1.7.1...v1.8.0) (2027-01-01)


### Features

* support $slice with $push $each ([#184](https://github.com/semics-tech/mongolite/issues/184)) ([a7c3724](https://github.com/semics-tech/mongolite/commit/a7c3724f502c39fcba4a0c59d5e574d0a92d8880))

## [1.7.1](https://github.com/semics-tech/mongolite/compare/v1.7.0...v1.7.1) (2026-12-06)


### Bug Fixes

* reject $where filters instead of silently ignoring them ([#178](https://github.com/semics-tech/mongolite/issues/178)) ([1a0c42f](https://github.com/semics-tech/mongolite/commit/1a0c42f0efae3fbbb3d849e60c7f4972d7da73c2))
* upsert seeds the new document from filter equality fields ([#173](https://github.com/semics-tech/mongolite/issues/173)) ([bbb409c](https://github.com/semics-tech/mongolite/commit/bbb409c99ef7e6d189d8ba13cf54b482e4e292e8))

# [1.7.0](https://github.com/semics-tech/mongolite/compare/v1.6.0...v1.7.0) (2026-11-15)


### Bug Fixes

* **cloudflare:** always restore parked triggers if an undo statement fails ([50facdd](https://github.com/semics-tech/mongolite/commit/50facddce9ed89f4fe3cad8f1c68f6c4cf8aab1b))
* **cloudflare:** mark recovery done only after it succeeds ([fbfd8cc](https://github.com/semics-tech/mongolite/commit/fbfd8cceddcaf2414421598d6b97aac20c972a73))
* **cloudflare:** strip trailing semicolons without a backtracking regex ([c63f1c2](https://github.com/semics-tech/mongolite/commit/c63f1c25d4b57b44bd8dd76e650ac83075da95be))


### Features

* **cloudflare:** emulate session transactions with an undo log ([7edbbd2](https://github.com/semics-tech/mongolite/commit/7edbbd2af33914929285fe5cb96088340e8a9248))

# [1.6.0](https://github.com/semics-tech/mongolite/compare/v1.5.0...v1.6.0) (2026-10-26)


### Features

* **transactions:** opt-in retry for withTransaction (experimental) ([#122](https://github.com/semics-tech/mongolite/issues/122)) ([6abdb8b](https://github.com/semics-tech/mongolite/commit/6abdb8b0c66b9eaf2aa0878fb58c08ddbfbb9314))

# [1.5.0](https://github.com/semics-tech/mongolite/compare/v1.4.2...v1.5.0) (2026-10-22)


### Features

* require Node 24.16+/26.1+ for node:sqlite default, clear error, trademark disclaimer ([#120](https://github.com/semics-tech/mongolite/issues/120)) ([2fa1795](https://github.com/semics-tech/mongolite/commit/2fa1795a0c51fe6eaffbe07bc8f7261bf24c9e8f))

## [1.4.2](https://github.com/semics-tech/mongolite/compare/v1.4.1...v1.4.2) (2026-10-21)


### Bug Fixes

* **aggregate:** throw on unknown stages/accumulators, evaluate expressions, add $lookup, $replaceRoot, $addToSet ([#113](https://github.com/semics-tech/mongolite/issues/113)) ([67558ac](https://github.com/semics-tech/mongolite/commit/67558ac144fc6cdc39bc33c1e29952813f6fb312))

## [1.4.1](https://github.com/semics-tech/mongolite/compare/v1.4.0...v1.4.1) (2026-10-18)


### Bug Fixes

* FindCursor.count() ignores its filter and returns the whole collection count ([572ad09](https://github.com/semics-tech/mongolite/commit/572ad09170f1ed2457a1d73f9a72d764ebc2fff6)), closes [#86](https://github.com/semics-tech/mongolite/issues/86)

# [1.4.0](https://github.com/semics-tech/mongolite/compare/v1.3.0...v1.4.0) (2026-08-07)


### Features

* replicate to MongoDB, directly or through a remote HTTP API ([#85](https://github.com/semics-tech/mongolite/issues/85)) ([2afe380](https://github.com/semics-tech/mongolite/commit/2afe380620fcde8d0445a07a6d864a251f010ca1))

# [1.3.0](https://github.com/semics-tech/mongolite/compare/v1.2.0...v1.3.0) (2026-08-07)


### Features

* **cli:** guided explorer that needs no MongoDB syntax ([#84](https://github.com/semics-tech/mongolite/issues/84)) ([1a08b4d](https://github.com/semics-tech/mongolite/commit/1a08b4dffa16fd78ed8e6ea721ecd5a75be0f571))

# [1.2.0](https://github.com/semics-tech/mongolite/compare/v1.1.0...v1.2.0) (2026-08-03)


### Bug Fixes

* $nin/$in/$all missed the missing-field case in SQL find() ([a8f5799](https://github.com/semics-tech/mongolite/commit/a8f579930d787f6ba6c657d3686d8af841f72429))
* stop one bad row or one scalar field breaking a collection's queries ([2f8861a](https://github.com/semics-tech/mongolite/commit/2f8861a1677b03615aaac93421e02965e8eb0dff))


### Features

* shared connections, busy_timeout, and fix the WAL default ([ba8c471](https://github.com/semics-tech/mongolite/commit/ba8c471e324c7127dc7cc4a289862ee4e9490752))

# [1.1.0](https://github.com/semics-tech/mongolite/compare/v1.0.0...v1.1.0) (2026-08-03)


### Features

* add CommonJS build alongside ESM; repo completeness fixes ([8499168](https://github.com/semics-tech/mongolite/commit/849916811439218373e253268ec1c4e899726649))

# [1.0.0](https://github.com/semics-tech/mongolite/compare/v0.8.5...v1.0.0) (2026-08-03)


* feat!: publish as scoped package @semics-tech/mongolite ([b8be206](https://github.com/semics-tech/mongolite/commit/b8be2069ffe3d60648d6b1acf99b95c414dc1260))


### BREAKING CHANGES

* the package published to npm moves from `mongolite-ts` to
the scoped name `@semics-tech/mongolite`, matching the GitHub org/repo name
and dropping the "-ts" suffix mismatch. `mongolite-ts` will no longer
receive updates; update your dependency and imports to `@semics-tech/mongolite`
(and `@semics-tech/mongolite/cloudflare` for the Cloudflare entry point).

Also fixes a broken CONTRIBUTING.md issue-tracker link (leftover
YOUR_USERNAME placeholder), and moves the README's comparison table below
the Quick Start section so setup comes first.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>

## [0.8.5](https://github.com/semics-tech/mongolite/compare/v0.8.4...v0.8.5) (2026-08-03)


### Bug Fixes

* resolve prettier lint failures breaking CI, ignore incompatible typescript major bump ([10704c4](https://github.com/semics-tech/mongolite/commit/10704c404bda9fb6f89f82eddbfac58600114270))

## [0.8.4](https://github.com/semics-tech/mongolite/compare/v0.8.3...v0.8.4) (2026-07-15)

## [0.8.3](https://github.com/semics-tech/mongolite/compare/v0.8.2...v0.8.3) (2026-07-15)


### Bug Fixes

* correct $in/$all matching for array fields with Date values and nested objects ([83af1e4](https://github.com/semics-tech/mongolite/commit/83af1e415d4d49cfe3e097a198896cc77b45c27c))

## [0.8.2](https://github.com/semics-tech/mongolite/compare/v0.8.1...v0.8.2) (2026-07-15)


### Bug Fixes

* treat empty projection object as no restriction ([4a9da0e](https://github.com/semics-tech/mongolite/commit/4a9da0ed0d5ef70d536e6c5031677d09f55d25aa))

## [0.8.1](https://github.com/semics-tech/mongolite/compare/v0.8.0...v0.8.1) (2026-07-15)


### Bug Fixes

* issues with $in filter ([e303174](https://github.com/semics-tech/mongolite/commit/e303174437d52af9dbae4b972e6eddb1ca2081cf))

# [0.8.0](https://github.com/semics-tech/mongolite/compare/v0.7.2...v0.8.0) (2026-03-24)


### Features

* multi-backend adapter support — Cloudflare Durable Objects and Browser (sql.js) ([#43](https://github.com/semics-tech/mongolite/issues/43)) ([c44c051](https://github.com/semics-tech/mongolite/commit/c44c051e30faaae2469bced818d05aeb93d93312))

## [0.7.2](https://github.com/semics-tech/mongolite/compare/v0.7.1...v0.7.2) (2026-03-24)


### Bug Fixes

* trigger publish workflow on GitHub release published event ([#46](https://github.com/semics-tech/mongolite/issues/46)) ([4fffe04](https://github.com/semics-tech/mongolite/commit/4fffe0483b8310c5c91cda78d3c5f11efebe1cac))

## [0.7.1](https://github.com/semics-tech/mongolite/compare/v0.7.0...v0.7.1) (2026-03-24)


### Bug Fixes

* **ci:** repair publish workflow — broken action versions and missing npm auth ([#44](https://github.com/semics-tech/mongolite/issues/44)) ([8745bad](https://github.com/semics-tech/mongolite/commit/8745bad3cb1e27932faf6427b69ebe90944e793f))

# [0.7.0](https://github.com/semics-tech/mongolite/compare/v0.6.2...v0.7.0) (2026-03-24)


### Bug Fixes

* restore Dependabot functionality — missing labels, lint errors, and npm vulnerabilities ([#23](https://github.com/semics-tech/mongolite/issues/23)) ([f6eff71](https://github.com/semics-tech/mongolite/commit/f6eff711b07e489e11d831bb67048c82514cfbdb))
* separate semantic release from npm publish; add tag-triggered publish workflow; set Node 24 as default (LTS) ([#36](https://github.com/semics-tech/mongolite/issues/36)) ([4de8a36](https://github.com/semics-tech/mongolite/commit/4de8a3668b2219cfa243d01fde1bdfb70669b486))


### Features

* automated semantic versioning and npm publish pipeline ([#29](https://github.com/semics-tech/mongolite/issues/29)) ([4959460](https://github.com/semics-tech/mongolite/commit/49594603a796941737068ad2075dc69e54fb8f49))
* MongoDB client feature parity for mongolite ([#27](https://github.com/semics-tech/mongolite/issues/27)) ([af1a7d5](https://github.com/semics-tech/mongolite/commit/af1a7d5e96c598dce5578e9b58c22b0a86755323))

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2025-06-26

### Changed
- Migrated from sqlite3 to better-sqlite3 for improved performance
- Added support for Write-Ahead Logging (WAL) mode
- Updated documentation and examples to reflect new dependency

## [0.1.0] - 2025-05-31

### Added
- Initial release
- Basic MongoDB-like API with SQLite backend
- Support for CRUD operations (insertOne, findOne, find, updateOne, deleteOne)
- Query operators: $eq, $ne, $gt, $gte, $lt, $lte, $in, $nin, $exists
- Update operators: $set, $unset, $inc, $push, $pull
- FindCursor with support for limit, skip, sort, and projection
- Comprehensive test suite
- Documentation and examples
