# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [0.26.1](https://github.com/d-zero-dev/nitpicker/compare/v0.26.0...v0.26.1) (2026-12-29)

### Bug Fixes

* **deps:** update dependency @hono/node-server to v2.2.0 ([399e597](https://github.com/d-zero-dev/nitpicker/commit/399e5974e2f527838f15718cb32ee54b50e736bc))
* **deps:** update dependency @tanstack/react-table to v9.3.6 ([e0dee59](https://github.com/d-zero-dev/nitpicker/commit/e0dee59df9c394e2f00c9c6a60a4100bbc2d24cd))
* **deps:** update dependency @tanstack/react-table to v9.3.7 ([078d4a6](https://github.com/d-zero-dev/nitpicker/commit/078d4a65ea0818a981bf95679918d5752edd756b))
* **deps:** update dependency @tanstack/react-table to v9.3.8 ([e0801cd](https://github.com/d-zero-dev/nitpicker/commit/e0801cd0b6ba576169e26ea1fc1f20bbf84bef57))
* **deps:** update dependency hono to v5 ([48a34c4](https://github.com/d-zero-dev/nitpicker/commit/48a34c4b2b8e770681c4c473dbe9dc83f915165f))
* **deps:** update dependency sigma to v4.1.4 ([882f567](https://github.com/d-zero-dev/nitpicker/commit/882f56704521d1f35862aeb52103eddf2375efd3))
* **deps:** update dependency tar to v8.2.0 ([6aa1a1e](https://github.com/d-zero-dev/nitpicker/commit/6aa1a1ec06a7c7eb6118fc1fa3878b267730efbf))
* **deps:** update dependency tar to v8.2.1 ([eeecf2d](https://github.com/d-zero-dev/nitpicker/commit/eeecf2df12099fa3ef3341120ee6bb2a5474c50a))


# [0.26.0](https://github.com/d-zero-dev/nitpicker/compare/v0.25.2...v0.26.0) (2026-12-25)

* fix(cli)!: keep the crawled data when the archive cannot be written ([88e0d23](https://github.com/d-zero-dev/nitpicker/commit/88e0d2381b06425083fcfe9f71db47e1fea1c65d))
* fix(archive)!: stop deleting the directory that has the name of the archive ([434b697](https://github.com/d-zero-dev/nitpicker/commit/434b697a0f6293f211fb78bff885b2faa6fb1494))
* refactor(cli)!: remove the two options that never had an effect ([977f93d](https://github.com/d-zero-dev/nitpicker/commit/977f93dd9f418139c4fdc154ef302b6fd00621db))
* refactor(viewer)!: drop the unused max-excluded-depth from the summary ([3af3d0d](https://github.com/d-zero-dev/nitpicker/commit/3af3d0d75a212c6473c34bffe1f3dd390ac4b570))
* refactor(query)!: drop the unused max-excluded-depth from the summary ([10c3058](https://github.com/d-zero-dev/nitpicker/commit/10c305806bf0c9abce43ce9c62fbb77317e05373))
* refactor(crawler)!: remove the two options that never had an effect ([36ebd98](https://github.com/d-zero-dev/nitpicker/commit/36ebd98a9c35ed0aa5b964fc87af854a6b06106b))
* refactor(archive)!: make the unused max-excluded-depth setting optional ([1efaffe](https://github.com/d-zero-dev/nitpicker/commit/1efaffe1f6a7b8e866510653d9c7b7d450d9ba3d))

### Bug Fixes

* **archive:** invalidate the viewer read model before the crawl data changes ([e28e79c](https://github.com/d-zero-dev/nitpicker/commit/e28e79cc7301ebfb98cb7d8c8d05d7512532c709))
* **archive:** refuse statements of a transaction after an automatic rollback ([a6f5254](https://github.com/d-zero-dev/nitpicker/commit/a6f525489973c4af638af3e13a3e31d9a05e56ba)), closes [#576](https://github.com/d-zero-dev/nitpicker/issues/576)
* **archive:** stop following nested symbolic links when totaling a directory ([e8980bc](https://github.com/d-zero-dev/nitpicker/commit/e8980bc0c242fb82b6e941fbe7066ea3ec9e4036)), closes [#577](https://github.com/d-zero-dev/nitpicker/issues/577)
* **archive:** update tar to v8 ([d4077d8](https://github.com/d-zero-dev/nitpicker/commit/d4077d885402ba99f2754ae0e6c4475652064d19))
* **cli:** accept a directory with the name of the output in concat and split ([0651271](https://github.com/d-zero-dev/nitpicker/commit/0651271421c58f267ad49b08fc97af1a51d3f68a))
* **cli:** count found-but-not-scraped URLs in the match-urls summary ([31126f8](https://github.com/d-zero-dev/nitpicker/commit/31126f855bb4b57c8efdd9f4f7bd545d9249262f))
* **cli:** crawl the page list that pipeline receives ([708c92d](https://github.com/d-zero-dev/nitpicker/commit/708c92ddb448b44a57a5e28936ca53aeddeefe0e))
* **cli:** drop the issue number from the help of viewer-build ([01ff2e9](https://github.com/d-zero-dev/nitpicker/commit/01ff2e9bc0711b049acf9a3d16e74eb68fa31d7c))
* **cli:** point list-mode transfer warnings at --retry-failed ([693b0cf](https://github.com/d-zero-dev/nitpicker/commit/693b0cf24bfcfba28bc681486581dda76e42af5e))
* **core:** report an abort even when the native call finished first ([daf2540](https://github.com/d-zero-dev/nitpicker/commit/daf254086d29a7433f6efe49dd37aba1d302f805))
* **crawler:** accept response headers up to 256KB in outbound requests ([cf76932](https://github.com/d-zero-dev/nitpicker/commit/cf76932156d4b37c3c680ebd75897318add309d2))
* **crawler:** invalidate the viewer read model when a re-crawl starts ([fffbc38](https://github.com/d-zero-dev/nitpicker/commit/fffbc38de8eeeddf6ab6bc9ee355db425401f5f4))
* **crawler:** resume a crawl to the directory of its archive ([d4a8e99](https://github.com/d-zero-dev/nitpicker/commit/d4a8e9970bf99353030994c19ed575ed0235169f))
* **crawler:** retry failed pages of list-mode archives without recursion ([705a5db](https://github.com/d-zero-dev/nitpicker/commit/705a5db2d2258f127397e88cb30ad19294f5c317))
* **crawler:** show a resume command that the cli accepts ([0a182f3](https://github.com/d-zero-dev/nitpicker/commit/0a182f301c0329c0b2d4831819f18666bfcacf96))
* **crawler:** treat an unreachable robots.txt as a full disallow ([ebcf16d](https://github.com/d-zero-dev/nitpicker/commit/ebcf16dc85393d23d8e522f73bae6e134c842904))
* **deps:** update dependency @hono/node-server to v2.1.13 ([ed5b64d](https://github.com/d-zero-dev/nitpicker/commit/ed5b64d86a48bd6d94c95b7951e1cb171768d030))
* **deps:** update dependency @modelcontextprotocol/sdk to v1.32.3 ([5144107](https://github.com/d-zero-dev/nitpicker/commit/51441079f052a399265ab51e86be2409ee309b86))
* **deps:** update dependency @tanstack/react-table to v9.3.4 ([764a9d0](https://github.com/d-zero-dev/nitpicker/commit/764a9d0b21500ad1e528f02a815d2e874fccd64f))
* **deps:** update dependency @tanstack/react-table to v9.3.5 ([f6a9cb7](https://github.com/d-zero-dev/nitpicker/commit/f6a9cb7bb03b58a15098234e3ab63f1a552e05e4))
* **deps:** update dependency @tanstack/react-virtual to v3.14.32 ([5460ca5](https://github.com/d-zero-dev/nitpicker/commit/5460ca5e2e9ba2da0e09bf4cc1801ac046196159))
* **deps:** update dependency css-what to v8.1.0 ([461624e](https://github.com/d-zero-dev/nitpicker/commit/461624e470735895858d2d7a519397b36b5a6f82))
* **deps:** update dependency hono to v4.13.26 [security] ([ab6f100](https://github.com/d-zero-dev/nitpicker/commit/ab6f100063fb26457387fe4bc3698136bc546b28))
* **deps:** update dependency hono to v4.13.27 ([5949822](https://github.com/d-zero-dev/nitpicker/commit/59498229e9ba09a0529d9e672218d01946498dbf))
* **deps:** update dependency hono to v4.13.28 ([48695da](https://github.com/d-zero-dev/nitpicker/commit/48695daf582386b0bcadaaeb1a8efa2fc47e6b5d))
* **deps:** update dependency sigma to v4.1.2 ([a813e32](https://github.com/d-zero-dev/nitpicker/commit/a813e32c241e5a7ecc7cc1a020c3fa38e5441704))
* **deps:** update dependency sigma to v4.1.3 ([11f01b4](https://github.com/d-zero-dev/nitpicker/commit/11f01b4f1cb2dd151e61844d0afcf8cb72b9f66e))
* **deps:** update react ([0f699d6](https://github.com/d-zero-dev/nitpicker/commit/0f699d6ad684b5e325478ff28767834e150aea37))
* **deps:** update tanstack ([7d73eb7](https://github.com/d-zero-dev/nitpicker/commit/7d73eb7fae97d13f6da7148c04a3e618ba56b8f8))
* **github:** fail ci-ok unless every job it needs succeeded ([bccd17a](https://github.com/d-zero-dev/nitpicker/commit/bccd17a82df644d7042581872ef5dc78e7574d79)), closes [d-zero-dev/kamado#633](https://github.com/d-zero-dev/kamado/issues/633)
* **github:** make full-ci-ok read the result of every job of the run ([6205def](https://github.com/d-zero-dev/nitpicker/commit/6205def4ecc93f119c12ea449a5ab42535383634))
* **query:** do not name a redirect as a reason for an unmatched url ([e63cef9](https://github.com/d-zero-dev/nitpicker/commit/e63cef9b22cbde09442840847c98f711d893c248))
* **query:** keep the directory that has the name of the archive ([8a21360](https://github.com/d-zero-dev/nitpicker/commit/8a21360ade328d72fade18a74e459140b1f0f0e3))
* **query:** report whether a match-urls row was scraped as a crawl target ([b986981](https://github.com/d-zero-dev/nitpicker/commit/b986981d2d28b515a67c75ea3f86cfa13fc62cb1))
* **repo:** delete the working directory when a migration script cannot write ([2508059](https://github.com/d-zero-dev/nitpicker/commit/2508059aa87a5b266c826f3a0de5f24563dcc439))
* **report-google-sheets:** show the progress of the last request of a sheet ([2769d5e](https://github.com/d-zero-dev/nitpicker/commit/2769d5efe924de47d3c05df792e445fa9502d1a6))
* **viewer:** call the counts of the main content characters ([c078fa0](https://github.com/d-zero-dev/nitpicker/commit/c078fa0131985ae7624838cd4646c22df6c65583))
* **viewer:** use common terms in the messages of the viewer ([858c3cf](https://github.com/d-zero-dev/nitpicker/commit/858c3cf3b8b84c06e5abae40300f115117da1c96))

### Features

* **archive:** make robots.txt-unreachable skips resettable ([2fe63ef](https://github.com/d-zero-dev/nitpicker/commit/2fe63ef3b106a038814b3f32bf6eda532180dfa0))

### BREAKING CHANGES

* `--max-excluded-depth` and `--image-file-size-threshold` are gone
  from `crawl` and `pipeline`. A command that still passes them runs as before,
  because unknown options are ignored together with their value.
* `Archive.create()` and `Archive.open()` throw if `._nitpicker-<name>` has the data
  of an unfinished session. `create()` mixed that data into the new archive, and `open()` deleted it.
  Continue the session with `Archive.resume()`, or delete the directory if you do not need the data.
* `Config.maxExcludedDepth` is now `number | undefined`. Code that
  reads it must handle `undefined`; the value never had an effect.
* `crawl`, `pipeline` and `viewer-build` stop if the data of an unfinished session
  with the same name is in the current directory. A crawl mixed that data into its archive, and the
  commands that update an archive deleted it. Run the `crawl --resume` command in the message, or
  delete the directory if you do not need the data.
* `maxExcludedDepth` and `imageFileSizeThreshold` are no longer
  part of the crawl options. Remove them from the calls; the crawl does not change.
* `SummaryResult` has no `maxExcludedDepth` anymore. It is also gone
  from `query summary` and from the summary tool of the MCP server. No replacement is
  needed, because the value never had an effect.
* the response of `/api/summary` has no `maxExcludedDepth` anymore,
  and the summary view does not show it. No replacement is needed, because the value
  never had an effect.


## [0.25.2](https://github.com/d-zero-dev/nitpicker/compare/v0.25.1...v0.25.2) (2026-12-03)

### Bug Fixes

* **archive:** name the cause when COMMIT fails after SQLite rolled the transaction back ([3926b05](https://github.com/d-zero-dev/nitpicker/commit/3926b054a9b3d0174fe57d52fb4887aeb670079a))
* **deps:** update dependency hono to v4.13.22 ([17ab7a8](https://github.com/d-zero-dev/nitpicker/commit/17ab7a824daa69db5da8cd87016060e56840b294))
* **deps:** update dependency hono to v4.13.23 ([b015d15](https://github.com/d-zero-dev/nitpicker/commit/b015d155a83043c6646c2b760e86661bb35180bd))
* **deps:** update dependency robots-parser to v3.1.1 ([248c63f](https://github.com/d-zero-dev/nitpicker/commit/248c63fc837803addae2c217fd08f8458622b1e9))
* **deps:** update dependency robots-parser to v3.1.2 ([69f0772](https://github.com/d-zero-dev/nitpicker/commit/69f0772da9704b799b5b6de9021f59d00adac2dc))
* **deps:** update dependency tar to v7.5.24 ([5cc5d73](https://github.com/d-zero-dev/nitpicker/commit/5cc5d7364e5d6a7dd3eaa48dfc31e01ef9aef84b))
* **deps:** update hono ([9541c67](https://github.com/d-zero-dev/nitpicker/commit/9541c673909c8973b2f0b7f38fe9764768c86407))
* **deps:** update react ([4659640](https://github.com/d-zero-dev/nitpicker/commit/4659640ec2713d362b09cd18e3b5661aae7ae761))
* **deps:** update tanstack ([b7fa02e](https://github.com/d-zero-dev/nitpicker/commit/b7fa02ec8ebaa5b5457609ab5f18881b098ec1db))


## [0.25.1](https://github.com/d-zero-dev/nitpicker/compare/v0.25.0...v0.25.1) (2026-11-13)

### Bug Fixes

- **crawler:** trim JS license scan body to byteLimit ([153667b](https://github.com/d-zero-dev/nitpicker/commit/153667be866fbcaf733ab7f64791c17d681119e0))
- **crawler:** update beholder and puppeteer for security advisories ([353cc40](https://github.com/d-zero-dev/nitpicker/commit/353cc40f193c4bc8fb08c45fd310f7f376e4ba79))
- **github:** build the darwin-arm64 addon on macos-15 ([3a9bbc4](https://github.com/d-zero-dev/nitpicker/commit/3a9bbc4401def70a73ab45ad8147b56c57bfbc28))

# [0.25.0](https://github.com/d-zero-dev/nitpicker/compare/v0.24.0...v0.25.0) (2026-10-28)

### Bug Fixes

- **archive:** send pages a read skips without HTML and check each read's page count ([f587082](https://github.com/d-zero-dev/nitpicker/commit/f5870824bef0de73612b88e257886dea7e49331f))
- **archive:** surface the original error when SQLite rolls a transaction back by itself ([93638f2](https://github.com/d-zero-dev/nitpicker/commit/93638f2a2ff6535638bc4a4010bd7397382db889))
- **core:** decide streaming samples upfront and tell which pages each read uses ([981ec6b](https://github.com/d-zero-dev/nitpicker/commit/981ec6bf303a508e1db65e53ef6658dff53c91f2))
- **core:** find the body with capture-free regex searches and sharpen loader diagnostics ([1b23419](https://github.com/d-zero-dev/nitpicker/commit/1b23419d821492eb67647c3abaf6cfd55816f499)), closes [#425](https://github.com/d-zero-dev/nitpicker/issues/425)
- **core:** require a tag-name boundary after body when extracting the body ([f26bf0c](https://github.com/d-zero-dev/nitpicker/commit/f26bf0cacb7a4113802d3dcac6ed7e49d147e5eb)), closes [#434](https://github.com/d-zero-dev/nitpicker/issues/434)
- **query:** number isolated components in a deterministic order ([917b134](https://github.com/d-zero-dev/nitpicker/commit/917b13416507a2f6a389f5ac564f795d1eab8eed)), closes [#434](https://github.com/d-zero-dev/nitpicker/issues/434)
- **report-google-sheets:** retry rate-limit errors from a different gaxios version ([96973be](https://github.com/d-zero-dev/nitpicker/commit/96973be6eb5416e43f93db987fc1a4f17acad62a))
- **test-server:** rebuild the report/query e2e fixture for viewer read model v36 ([ad4a702](https://github.com/d-zero-dev/nitpicker/commit/ad4a702116ba0c03f66beb9839676b0e06eab96d))

### Features

- **archive:** add a wrapper for the native stored-HTML selector matcher ([48592d8](https://github.com/d-zero-dev/nitpicker/commit/48592d82a862a8e56a76222c5576bb4b6290ab9b))
- **archive:** add helpers that free finished statements and tune a connection for a bulk write ([d8fa8d4](https://github.com/d-zero-dev/nitpicker/commit/d8fa8d498775535912072c6fcb6b287cc4a8305c))
- **archive:** classify templates with the native run and drop the TypeScript engine ([6ff6825](https://github.com/d-zero-dev/nitpicker/commit/6ff6825eeac31397f4c51fd79ddc6a9ddcd32187))
- **archive:** classify templates with the native Stage A ([bdec678](https://github.com/d-zero-dev/nitpicker/commit/bdec67857a1db32e68f22fc57ea56afa3d864721))
- **archive:** detect structural technology signals with the native matcher ([8c7b41b](https://github.com/d-zero-dev/nitpicker/commit/8c7b41b444e045e9c2d00c4070937deecff02ff2)), closes [#430](https://github.com/d-zero-dev/nitpicker/issues/430)
- **archive:** hash stored HTML from bytes and keep the JS body-hash stages out of the build ([a8d6fe9](https://github.com/d-zero-dev/nitpicker/commit/a8d6fe973bbdc94d8f6afd6de08939a98f091176)), closes [#425](https://github.com/d-zero-dev/nitpicker/issues/425)
- **archive:** limit the JS-side decode too, and name an undecodable snapshot ([bf59a6f](https://github.com/d-zero-dev/nitpicker/commit/bf59a6fbdf7dde5dcdcf48016a34c69146cfb76c))
- **archive:** pass an abort signal to the native snapshot scans and expose the settings check ([9f176cc](https://github.com/d-zero-dev/nitpicker/commit/9f176ccd956944ed8f0b82bbe4f273daacd9716c))
- **archive:** pass the memory limit to the classifier and return the blocks it sampled ([5403642](https://github.com/d-zero-dev/nitpicker/commit/54036421932f6bd9ca99473376fc8aa03ed4e2ad))
- **archive:** route alias keys and grouping through the native addon ([9c405ef](https://github.com/d-zero-dev/nitpicker/commit/9c405ef66b7e7d47a4d4e3f2de44ecaf02f2241c))
- **archive:** stop holding every Page handle before template classification ([c5ddc81](https://github.com/d-zero-dev/nitpicker/commit/c5ddc8159298f0c6a8913e08f0e2b19ec84954a1))
- **archive:** wrap the native snapshot search and pattern check ([02a4ca1](https://github.com/d-zero-dev/nitpicker/commit/02a4ca11b5b9b9680e7bbfa4a60bb30ff46446c1))
- **cli:** add --template-memory-budget and report the blocks the classifier sampled ([617b970](https://github.com/d-zero-dev/nitpicker/commit/617b9703e924c8b5f37bb940741aa8dfc0f5090b))
- **cli:** refuse a bad search-html pattern before opening the archive and add --literal ([50dd1ca](https://github.com/d-zero-dev/nitpicker/commit/50dd1ca4b724bbeb32fd968a124921412b4c0eee))
- **cli:** refuse an invalid native pool setting before a command starts ([19e98e3](https://github.com/d-zero-dev/nitpicker/commit/19e98e3cd247051338c415f882dced0fa7135f7e))
- **cli:** show the stored-HTML listing step of template classification ([df575d1](https://github.com/d-zero-dev/nitpicker/commit/df575d10803472794222bf79dea08adae772e1bc))
- **core:** add native union-find, alias keys and alias grouping ([51d370e](https://github.com/d-zero-dev/nitpicker/commit/51d370e6fe44b35bf1ccc2a1bd5dd0ed6ca2db1c))
- **core:** add nitpicker_url_key and computeUrlSortRanks ([3f7d64a](https://github.com/d-zero-dev/nitpicker/commit/3f7d64a7c45a6e827033552a856bc6e41d545b33))
- **core:** cluster every block whole unless its table or the held pages are too large ([903f1ee](https://github.com/d-zero-dev/nitpicker/commit/903f1ee606690497af8b11aa47106d123f2f952b))
- **core:** fold identical comparison sets before the Stage A similarity table ([8a05c9c](https://github.com/d-zero-dev/nitpicker/commit/8a05c9c6d26042e170b45de328ea5f42da5b0533))
- **core:** fuse the body hash stages and port structural technology detection ([54e704a](https://github.com/d-zero-dev/nitpicker/commit/54e704a157f178086eb966ecaac106d24c6ca44f)), closes [#430](https://github.com/d-zero-dev/nitpicker/issues/430)
- **core:** hold less of each page's parse results until its block is clustered ([91cba17](https://github.com/d-zero-dev/nitpicker/commit/91cba17326962981bba02aef025b752d1632e500))
- **core:** judge stored HTML snapshots against CSS selectors natively ([8b0ed9a](https://github.com/d-zero-dev/nitpicker/commit/8b0ed9a1d6d152ff80063c430a3d8cd282355cf0))
- **core:** run asynchronous native calls on a dedicated pool, with a concurrency limit and cancellation ([babbd2f](https://github.com/d-zero-dev/nitpicker/commit/babbd2f0a50e078fb8235e04e0d591582ac066bd))
- **core:** run Stage A of template classification natively ([b1b9b0f](https://github.com/d-zero-dev/nitpicker/commit/b1b9b0f18eca3530f5e2fd0f2bc07846cf2e8647))
- **core:** run the whole template classification natively ([69f78ab](https://github.com/d-zero-dev/nitpicker/commit/69f78ab1ef6b67142557f40c5ba7b8d29fc2f0d3)), closes [#426](https://github.com/d-zero-dev/nitpicker/issues/426)
- **core:** search stored HTML snapshots natively under a defined pattern contract ([2f90df2](https://github.com/d-zero-dev/nitpicker/commit/2f90df2e93b6b94180572006c8186480e4a95278))
- **core:** stop a zstd snapshot at the most a crawl can store, and on cancel ([76c708f](https://github.com/d-zero-dev/nitpicker/commit/76c708fee6fb52695cc217c532fc58447042ed04))
- **crawler:** match JS resource license banners with the native matcher ([edce476](https://github.com/d-zero-dev/nitpicker/commit/edce4768afeaff48ae84b49498ff9acef90fbc4a)), closes [#430](https://github.com/d-zero-dev/nitpicker/issues/430)
- **mcp-server:** describe the search_html pattern contract and add a literal argument ([3f138ac](https://github.com/d-zero-dev/nitpicker/commit/3f138ac9c96ab8a60fc1ec8346120864a289df1f))
- **mcp-server:** stop search_html and match_selector when the client cancels ([7929483](https://github.com/d-zero-dev/nitpicker/commit/7929483e834ea2b1a8ed0131037f7a944870cc30))
- **query:** free each statement's native memory while building the viewer read model ([44c161a](https://github.com/d-zero-dev/nitpicker/commit/44c161a6982d6c2d620b971cc1f7bc34be09b4f8))
- **query:** rank URLs with the native total-order key ([c5765e4](https://github.com/d-zero-dev/nitpicker/commit/c5765e471987fb74b9f483fd992a971ab233550a))
- **query:** run match-selector on the native matcher in parallel batches ([d65de37](https://github.com/d-zero-dev/nitpicker/commit/d65de37992b4a7126a1ce3f2f97a0d9c54c76133))
- **query:** search stored HTML through the native matcher and read patterns by contract ([9108f4f](https://github.com/d-zero-dev/nitpicker/commit/9108f4fd80e6bf9e46cc8f9b1633757cbeb94839))
- **query:** stop a snapshot scan when the caller's signal aborts ([025e256](https://github.com/d-zero-dev/nitpicker/commit/025e256854b468ff4e032964b10739c57ab6ce31))
- **query:** stop the body_hash backfill on an undecodable snapshot, naming it ([0fa7192](https://github.com/d-zero-dev/nitpicker/commit/0fa7192591212e2291c306bda276f71bbc728711))
- **query:** stream isolated-cluster edges and group aliases natively ([dada267](https://github.com/d-zero-dev/nitpicker/commit/dada2671e89e906acc2c9f895522fa35246a9073))
- **repo:** add the Rust @nitpicker/core addon and compute body_hash with it ([4563fa3](https://github.com/d-zero-dev/nitpicker/commit/4563fa3d1ec4b0818a1d3a0b287e8bbb2d79b7cd)), closes [#425](https://github.com/d-zero-dev/nitpicker/issues/425)

### Performance Improvements

- **query:** read link graph edges by one scan instead of a two-sided join ([18bb6b7](https://github.com/d-zero-dev/nitpicker/commit/18bb6b758f5d43c2395dbcedbd309d2ef42747ac))

# [0.24.0](https://github.com/d-zero-dev/nitpicker/compare/v0.23.1...v0.24.0) (2026-10-07)

### Bug Fixes

- **query:** match directory filters as path directories, not URL substrings ([81b2e19](https://github.com/d-zero-dev/nitpicker/commit/81b2e19ced5562fe7bfd9ca47336fc9721dc94b5)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)
- **query:** tighten match-selector after review ([26d2ae6](https://github.com/d-zero-dev/nitpicker/commit/26d2ae6365e283a99b0c5db0942c9d5c962ca0a9))
- **viewer:** ignore a whitespace-only directory on the live /api/pages path ([acf14e4](https://github.com/d-zero-dev/nitpicker/commit/acf14e4038676883443fccff7b27caede8b1a2f8)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)

### Features

- **cli:** add --header, --authorization and --header-file to crawl and pipeline ([8f13778](https://github.com/d-zero-dev/nitpicker/commit/8f13778f91c250f5c1e07aabb9bc8f81e6bdf4af))
- **cli:** add --url-pattern and --directory to query match-selector ([2c77c75](https://github.com/d-zero-dev/nitpicker/commit/2c77c75e7d7a49f6c1db9b7b861b13b591ac27ae)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)
- **cli:** add search-html, pages-by-resource and resource-hosts queries ([f20b957](https://github.com/d-zero-dev/nitpicker/commit/f20b95766223f87b5819b764e4c65639e871a17b))
- **cli:** add the match-selector query sub-command ([4a96e13](https://github.com/d-zero-dev/nitpicker/commit/4a96e13746008b489e77bac48c1bad8307aa2da6))
- **cli:** validate --directory before opening the archive and document its meaning ([b1ad235](https://github.com/d-zero-dev/nitpicker/commit/b1ad23560bd02e45a2c2cf90e0dc9107505e9270)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)
- **crawler:** send extra request headers to in-scope requests only ([5f26bc3](https://github.com/d-zero-dev/nitpicker/commit/5f26bc342052c181f231e1d9f0b9cad34f9333ee))
- **mcp-server:** expose HTML search, resource lookup and host inventory ([83e67d1](https://github.com/d-zero-dev/nitpicker/commit/83e67d1c0f722e016d426db3250120c7709f64dd))
- **mcp-server:** expose match-selector as the match_selector tool ([921951e](https://github.com/d-zero-dev/nitpicker/commit/921951ea5ccf85053371e01fe12b9082bbf97450))
- **query:** add HTML search, resource reverse lookup and host inventory ([784c370](https://github.com/d-zero-dev/nitpicker/commit/784c3701d7241c14eb8ff9d23de2d63fe64df2cc))
- **query:** add matchSelector to list pages by CSS selector over stored HTML ([2f06808](https://github.com/d-zero-dev/nitpicker/commit/2f06808964984520f6721fc12b0ac7b9107fafdd))
- **query:** export the supported selector grammar text ([6bd341f](https://github.com/d-zero-dev/nitpicker/commit/6bd341f6f73d4b14019b51db267fb0e8dd0c8af0))
- **query:** narrow match-selector scans by URL pattern and directory ([e1d08e6](https://github.com/d-zero-dev/nitpicker/commit/e1d08e6850f8511f61aa8481465b729f9143297d)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)

## [0.23.1](https://github.com/d-zero-dev/nitpicker/compare/v0.23.0...v0.23.1) (2026-10-06)

**Note:** Version bump only for package nitpicker-monorepo

# [0.23.0](https://github.com/d-zero-dev/nitpicker/compare/v0.22.2...v0.23.0) (2026-10-05)

### Bug Fixes

- **cli:** render viewer archive extraction progress on a single Lanes line ([d5e5ebc](https://github.com/d-zero-dev/nitpicker/commit/d5e5ebc498482f0db00b16c8ec415528d70084b9))
- **github:** move split.e2e.ts to the retry-exclude e2e shard ([254306f](https://github.com/d-zero-dev/nitpicker/commit/254306fdf4ff4532c92d6d54e9b01b9b9a5f4efa))
- **query:** scope Summary to the Page List row universe ([945e692](https://github.com/d-zero-dev/nitpicker/commit/945e692c189d8a690fe9274c0b34174e65a077a6)), closes [#370](https://github.com/d-zero-dev/nitpicker/issues/370)
- **test-server:** repair the two E2E failures left by the Summary scope change ([0f23d59](https://github.com/d-zero-dev/nitpicker/commit/0f23d59d335fc26678b8503071b283d87017bdec)), closes [#401](https://github.com/d-zero-dev/nitpicker/issues/401)
- **viewer:** align the status error breakdown with its parent bars ([51e0a32](https://github.com/d-zero-dev/nitpicker/commit/51e0a32bccc4a0bab4fb591fc4ae0987be4b6e7b))
- **viewer:** balance plain table column widths ([af4c9c9](https://github.com/d-zero-dev/nitpicker/commit/af4c9c9fe211d6d5166adecb62041a6cfa5a56fc))
- **viewer:** bring badge, link and dim text colors up to WCAG AA contrast ([b50ae49](https://github.com/d-zero-dev/nitpicker/commit/b50ae49d02153ca9dd3187d7a2cbdc2164b361de))
- **viewer:** drop the top margin of a heading that opens its container ([1d30b9d](https://github.com/d-zero-dev/nitpicker/commit/1d30b9d86385cb8f43dcd074300d3529cfce6915))
- **viewer:** give page-detail entry lists room between items ([1dd18d2](https://github.com/d-zero-dev/nitpicker/commit/1dd18d2bfc5da6644d706f5a054dd29d89e9edca))
- **viewer:** keep every heading level larger than the body text ([cd0bba1](https://github.com/d-zero-dev/nitpicker/commit/cd0bba18c76dc8869fdec1aff92d50e2eacfd7f5))
- **viewer:** move the technology stack's view-all link beside its heading ([8ec3f91](https://github.com/d-zero-dev/nitpicker/commit/8ec3f912d419098688d67cf91ef55f890e2fa614))
- **viewer:** render the fill of ratio bars ([13495d4](https://github.com/d-zero-dev/nitpicker/commit/13495d49b2148ce79091e85b8a5445d8ff2068ef))
- **viewer:** render the foundation report table through the real StaticTable ([0e9f942](https://github.com/d-zero-dev/nitpicker/commit/0e9f942e56f70283496bf6366b3889ac429240b5))
- **viewer:** show a disclosure chevron on expandable table rows ([6dfc0f2](https://github.com/d-zero-dev/nitpicker/commit/6dfc0f254d16234bb395e6d9908ac06ba82db6be))
- **viewer:** size ratio-bar labels to their content instead of a fixed width ([8d49985](https://github.com/d-zero-dev/nitpicker/commit/8d4998594b2a091725568305b878251923835104))
- **viewer:** stop the directory tree host heading from overriding the heading scale ([545d057](https://github.com/d-zero-dev/nitpicker/commit/545d0574e7c38feef43dcee3700c6127a250b76e))
- **viewer:** style the bare tables that rendered without any CSS ([d7ba7cf](https://github.com/d-zero-dev/nitpicker/commit/d7ba7cff0c08dc25ef07ca243ff012d5b43403a3))
- **viewer:** tidy detail-grid rows, wrapping and narrow layout ([8ccd6f1](https://github.com/d-zero-dev/nitpicker/commit/8ccd6f11e9b3483832320bdfa8e5b8583521b35c))

### Features

- **cli:** add concat/split commands ([7a82a30](https://github.com/d-zero-dev/nitpicker/commit/7a82a307576cd00df88095e0974178758b4ec0e2))
- **cli:** mention stored template names in the --templates help ([c57c961](https://github.com/d-zero-dev/nitpicker/commit/c57c961e582c0171fd9d8c59a912993844b7831f))
- **cli:** resolve --credentials from GOOGLE_AUTH_CREDENTIALS when omitted ([84c6a46](https://github.com/d-zero-dev/nitpicker/commit/84c6a46b4c2677232f6a7c288e04cf4f73327692)), closes [#398](https://github.com/d-zero-dev/nitpicker/issues/398)
- **core:** pass the detected main-content element to page-cluster ([8a7b80c](https://github.com/d-zero-dev/nitpicker/commit/8a7b80cf5249fee06c85c7888695360d84ae294d))
- **crawler,cli:** run page template classification as a standard crawl-end step ([1d810df](https://github.com/d-zero-dev/nitpicker/commit/1d810df0eacf6e96ee4f5e6b62f8e8d365d53de4))
- **crawler:** add ATTACH-based archive transfer engine for concat/split ([6dd7f64](https://github.com/d-zero-dev/nitpicker/commit/6dd7f64f43a02c24758e63f4225c53d7829b7de9))
- **crawler:** persist stable, human-facing labels for template clusters ([bf6ca9c](https://github.com/d-zero-dev/nitpicker/commit/bf6ca9c1d0823299d7509124a422c55ea0e258de))
- **query:** expose template labels on clusters, page lists and page detail ([6eaafac](https://github.com/d-zero-dev/nitpicker/commit/6eaafacd3b74c0ec7a3e07ec640be0c8d7bdef4f))
- **report-google-sheets:** create a Spreadsheet from a Drive folder URL ([cfb985f](https://github.com/d-zero-dev/nitpicker/commit/cfb985f7f69d1d895d9d13cf7aed32108eb80858))
- **report-google-sheets:** make credentialFilePath optional ([2f66679](https://github.com/d-zero-dev/nitpicker/commit/2f6667910fb4f68219c467889bc6941f57f97010))
- **viewer:** cover bare elements in foundation and color-code console types ([177e345](https://github.com/d-zero-dev/nitpicker/commit/177e3452c498b5411b9a7212abf2d909874699a8))
- **viewer:** emphasize the target URL and collapse the exclusions on the summary ([be19ffe](https://github.com/d-zero-dev/nitpicker/commit/be19ffe082a4b9b75e97d3c54195935d6d747cec))
- **viewer:** fix the heading scale, enrich bare lists and add foundation stories ([5f76b62](https://github.com/d-zero-dev/nitpicker/commit/5f76b62673c2f3ffd06cfe10317f05ab0b6b0432))
- **viewer:** group template clusters by landmark with a summary panel ([f1c5518](https://github.com/d-zero-dev/nitpicker/commit/f1c5518fbd4531dad7139e949404854e114fafcb))
- **viewer:** group template clusters by Pass-0 block instead of landmark ([78a465e](https://github.com/d-zero-dev/nitpicker/commit/78a465e77f5d944d4b5d531833045e40565c5412))
- **viewer:** label the internal -1 status as a fetch error ([c775fa8](https://github.com/d-zero-dev/nitpicker/commit/c775fa861705a42713d2f3adc86ecb39bcc34ca0))
- **viewer:** link technologies to a filtered Pages list instead of an inline list ([8f31603](https://github.com/d-zero-dev/nitpicker/commit/8f316032b4206e5fa4a2d985305dbed17cbd8cbe))
- **viewer:** open non-navigating URLs in a new window with an icon ([a354c1c](https://github.com/d-zero-dev/nitpicker/commit/a354c1c29031a65fcb9f766b332055922fdd864b))
- **viewer:** present template clusters as named cards with property headers ([b6a4819](https://github.com/d-zero-dev/nitpicker/commit/b6a4819ccc958862a3fcc1fa8c1d8017ab5eb273))
- **viewer:** set cluster identifiers in code and turn counts into property cards ([1c50452](https://github.com/d-zero-dev/nitpicker/commit/1c5045234941acf6eb24ba4c432e02d15e1dae19))
- **viewer:** show template labels instead of stylesheet/directory headings ([8f56eff](https://github.com/d-zero-dev/nitpicker/commit/8f56effd25c6afeba9e320db9ff8c3b3213e3fc6))
- **viewer:** split the status distribution into responses and fetch errors ([8e9a6b9](https://github.com/d-zero-dev/nitpicker/commit/8e9a6b972cf17609b59fb5e64616f7e88c62460b))
- **viewer:** widen the heading scale so each level is a distinct tier ([5e24ce3](https://github.com/d-zero-dev/nitpicker/commit/5e24ce368648b5e84c37a9aacc76899604074a6b))

## [0.22.2](https://github.com/d-zero-dev/nitpicker/compare/v0.22.1...v0.22.2) (2026-09-29)

### Bug Fixes

- **crawler:** exclude confirmed dedupe-cap shapes from pending state ([26bcf45](https://github.com/d-zero-dev/nitpicker/commit/26bcf457d998ccdec9ab3a1102a526bad494067c))

## [0.22.1](https://github.com/d-zero-dev/nitpicker/compare/v0.22.0...v0.22.1) (2026-09-18)

### Bug Fixes

- **analyze-axe:** re-inject axe-core into each page's own window ([376f1b9](https://github.com/d-zero-dev/nitpicker/commit/376f1b9396a4c685fed84326b970723c3c82c93e))
- **analyze-search:** stop relying on a bare global Node constructor ([b180d71](https://github.com/d-zero-dev/nitpicker/commit/b180d71ab396636e2faf614a4032f036af3f8593))
- **core:** stop exposing the page JSDOM window on globalThis ([d3f76a4](https://github.com/d-zero-dev/nitpicker/commit/d3f76a4f6b1378fc7ae8628df7184f68499b33a4))

# [0.22.0](https://github.com/d-zero-dev/nitpicker/compare/v0.21.0...v0.22.0) (2026-09-17)

### Bug Fixes

- **cli,test-server:** resolve CI-only lint error and stale e2e fixture ([07d13dc](https://github.com/d-zero-dev/nitpicker/commit/07d13dc3d6793bcd766bf891208b2f6cedd7ce35))
- **cli:** harden the crawl runtime console against edge cases ([03a5012](https://github.com/d-zero-dev/nitpicker/commit/03a5012f91677f1f6690c0c271500c404d832044)), closes [#294](https://github.com/d-zero-dev/nitpicker/issues/294)
- **cli:** hide the terminal's own cursor and show the command list on start ([2e85567](https://github.com/d-zero-dev/nitpicker/commit/2e855679c43bf936fca3e6f4e8498a94bf5b5007))
- **crawler:** exclude appended roots from metadataOnly restoration ([71d76d0](https://github.com/d-zero-dev/nitpicker/commit/71d76d0674e6d2150af85baddeb33b7f181f1fb8)), closes [#378](https://github.com/d-zero-dev/nitpicker/issues/378) [#369](https://github.com/d-zero-dev/nitpicker/issues/369)
- **crawler:** flatten percent-encoded query keys before shape hashing ([0b4c650](https://github.com/d-zero-dev/nitpicker/commit/0b4c650e2ca73fae34d82082265e042fa2df58d6)), closes [#351](https://github.com/d-zero-dev/nitpicker/issues/351)
- **crawler:** harden mid-crawl runtime option changes against edge cases ([9ab96bb](https://github.com/d-zero-dev/nitpicker/commit/9ab96bb62be6808da00fc1d903576d5b8fb66305))
- **crawler:** persist metadataOnly flag so resume restores it correctly ([ae153dd](https://github.com/d-zero-dev/nitpicker/commit/ae153ddef11e395df5e8005ab5231eae80efd6b8)), closes [#369](https://github.com/d-zero-dev/nitpicker/issues/369) [#350](https://github.com/d-zero-dev/nitpicker/issues/350)
- **crawler:** replay prior dedupe-cap observations on resuming sessions ([f867d9e](https://github.com/d-zero-dev/nitpicker/commit/f867d9ed4d0ebad4e584f765fa5f34cde85eca9e))
- **query:** exclude beholder image-scan noise from error-kind classification ([f364496](https://github.com/d-zero-dev/nitpicker/commit/f364496d28d01367e55696fb68be4ce367fcc86c))
- **report-google-sheets:** show progress while flushing the tail chunk ([6381d4d](https://github.com/d-zero-dev/nitpicker/commit/6381d4d0e2ea2685f80fe9740e4d97ae2097461e))
- **test-server:** regenerate the report/query e2e fixture for viewer read model v34 ([1d37501](https://github.com/d-zero-dev/nitpicker/commit/1d37501a2be1529af0eaa039d2f057d3da24f668))

- refactor(cli)!: rename inventory-runs query sub-command to list-reconcile-runs ([95135dc](https://github.com/d-zero-dev/nitpicker/commit/95135dc4c95d603c4ad2d298d34c23e257d0f1f8)), closes [#354](https://github.com/d-zero-dev/nitpicker/issues/354)

### Features

- **cli:** add --max-auto-retry flag and a distinct exit code ([a7d5b18](https://github.com/d-zero-dev/nitpicker/commit/a7d5b18c19079e4c1af33916f62809a90a57858a))
- **cli:** add --recrawl flag to crawl command ([a7a5332](https://github.com/d-zero-dev/nitpicker/commit/a7a5332432f60cc414839d69115cc2d95b6514c4))
- **cli:** add --sheets flag for explicit sheet selection ([52cc457](https://github.com/d-zero-dev/nitpicker/commit/52cc457780e70ff011e09433554031a7c90c3d9b))
- **cli:** add an interactive console to crawl for changing parallels/exclude/etc mid-run ([81d5ac1](https://github.com/d-zero-dev/nitpicker/commit/81d5ac1e225f92f860b878883bdaff2790f398d4))
- **cli:** add report --urls flag and query match-urls subcommand ([e1a52e9](https://github.com/d-zero-dev/nitpicker/commit/e1a52e9d5856ebd79623d048bfa44860cd3aad8c))
- **crawler:** add CrawlerOrchestrator.recrawl for URL-list-driven re-fetch ([1f440e2](https://github.com/d-zero-dev/nitpicker/commit/1f440e2352ff4d8301907fd7756958f83a16abd9))
- **crawler:** allow runtime changes to parallels/interval/excludes mid-crawl ([6bf41c0](https://github.com/d-zero-dev/nitpicker/commit/6bf41c0b61a73408a1172a34c01c5e8c3e1a1cc5)), closes [#350](https://github.com/d-zero-dev/nitpicker/issues/350)
- **crawler:** auto-retry pending pages before packaging an archive ([4418c06](https://github.com/d-zero-dev/nitpicker/commit/4418c0629af9fef4e0d5fdac360cea1d5de714b8))
- **crawler:** bump @d-zero/beholder to 5.0.0 and wire imageScan through ([ba30f23](https://github.com/d-zero-dev/nitpicker/commit/ba30f23978f755ddeb913299cca960d1a842abb9))
- **crawler:** store per-viewport image-scan outcome and use it for retry-failed ([e41c44f](https://github.com/d-zero-dev/nitpicker/commit/e41c44ffe262644ae1f998191c3dcd740138abeb))
- **mcp-server:** expose imageScan filter on list_pages/get_page_detail ([bfa00f6](https://github.com/d-zero-dev/nitpicker/commit/bfa00f651e6c461eb34f150518c48245c250ea6f))
- **query:** add independent ImageScanOutcome enum for image-scan codes ([f09b7a1](https://github.com/d-zero-dev/nitpicker/commit/f09b7a144d4f4b41c7689880396b9c279ca27902))
- **query:** add URL-list matching and report page-list URL filtering ([d9e2f33](https://github.com/d-zero-dev/nitpicker/commit/d9e2f33367026515d0bfdbe7c7bad6fb5afcd9cb))
- **query:** admit redirect-source rows into viewer_pages, scope fromList archives to roots ([3407943](https://github.com/d-zero-dev/nitpicker/commit/3407943a86495eae66644d50a0c610b9634bde13))
- **query:** expose imageScan on PageDetail/PageListItem/list filters ([af47250](https://github.com/d-zero-dev/nitpicker/commit/af47250bf1724044041740d90ee2a409365b87b9))
- **report-google-sheets:** add explicit --sheets selection to report() ([9a6e685](https://github.com/d-zero-dev/nitpicker/commit/9a6e685b269d2cfd2803ef8551771dd111c9f47d))
- **report-google-sheets:** add Redirect To column to Page List sheet ([2d50913](https://github.com/d-zero-dev/nitpicker/commit/2d509136982f64c65ad7e962188f6d9510392459))
- **report-google-sheets:** restrict report to a --urls allowlist ([29af296](https://github.com/d-zero-dev/nitpicker/commit/29af29676bf35ae78bb5f52e3a622262e1bba8bb))
- **report-html:** add Redirect To column to inner page report ([22af1ab](https://github.com/d-zero-dev/nitpicker/commit/22af1ab5ce44da3f1f46dbdb7f201294403de05c))
- **report-html:** restrict static HTML report to a --urls allowlist ([e989fbb](https://github.com/d-zero-dev/nitpicker/commit/e989fbbc26dd2eb632bcabb079b0136e0512196b))
- **viewer:** add Redirect To column and isRedirectSource filter, adopt viewer_pages schema v33 ([6249824](https://github.com/d-zero-dev/nitpicker/commit/62498249b64fd106cb98caa4b94516e6146b1dca))
- **viewer:** surface imageScan filter, badges, and page-detail display ([cd8ec3b](https://github.com/d-zero-dev/nitpicker/commit/cd8ec3b57c14588a33682e6004dd9428227d99f2))

### BREAKING CHANGES

- `query <archive> inventory-runs` no longer exists; use
  `query <archive> list-reconcile-runs` instead. No compatibility alias is
  provided (v0.x, breaking changes accepted). Follows the crawler/query-side

# [0.21.0](https://github.com/d-zero-dev/nitpicker/compare/v0.20.0...v0.21.0) (2026-08-27)

### Bug Fixes

- **cli:** exit 0 on HTML report cancel and drop stale --limit docs ([a8119a5](https://github.com/d-zero-dev/nitpicker/commit/a8119a5b5c16d5b5bddbc1687c6cf2f6f0cb5b1d))
- **report-google-sheets:** drop unused async on estimateRowCount ([a462325](https://github.com/d-zero-dev/nitpicker/commit/a462325e5ed52c19406aab8cf5bc0afe6e40ea1b))
- **report-html:** reuse query directory parsing and close archives on cancel ([6f740f1](https://github.com/d-zero-dev/nitpicker/commit/6f740f11efa38f3be51e4fd0c6296cebe472c2f2))
- **viewer:** keep only http(s) hrefs in static HTML reports ([576563f](https://github.com/d-zero-dev/nitpicker/commit/576563f5a487f7756c3c3b5d09424a626a3b2edd))

### Features

- **cli:** add mutually exclusive --html report output ([c669f66](https://github.com/d-zero-dev/nitpicker/commit/c669f667e28f991d1b59967deeda00e1b4257cbe))
- **query:** add page-list directory filters and resource counts ([fff95c2](https://github.com/d-zero-dev/nitpicker/commit/fff95c22de4fc537f1d1d1a9263962dfe663d569))
- **query:** export parsePageDirectoryPrefix for directory filters ([1e50fea](https://github.com/d-zero-dev/nitpicker/commit/1e50feaec9313e204d940c32b0d8215723f8199f))
- **report-html:** generate self-contained static HTML reports ([81b84d3](https://github.com/d-zero-dev/nitpicker/commit/81b84d3504120d5522f8b6d3939af225faa8777e))
- **viewer:** add static HTML report document renderer ([cd145c1](https://github.com/d-zero-dev/nitpicker/commit/cd145c1b010238a7b9d04ede7de4304764693d08))
- **viewer:** highlight missing resources, 400+ statuses, and console errors ([aa9d1b4](https://github.com/d-zero-dev/nitpicker/commit/aa9d1b42c1d45f356a9c559602aff83df81c782b))

# [0.20.0](https://github.com/d-zero-dev/nitpicker/compare/v0.19.0...v0.20.0) (2026-08-26)

### Bug Fixes

- **cli:** render report's archive extraction progress through Lanes ([764966a](https://github.com/d-zero-dev/nitpicker/commit/764966a05800016b3bd49d6dc7a781a07b74d087))
- **crawler:** stop cross-host redirect leak; honor fetchExternal in list ([3b3cc12](https://github.com/d-zero-dev/nitpicker/commit/3b3cc128e022d12eac478312691f6067162f1b1a))
- **query:** chunk whereIn batches, fix URL decomposition, exclude title-only pages ([4ea205f](https://github.com/d-zero-dev/nitpicker/commit/4ea205fb110b1f21be7fd39b2b08c955a8398ee6))
- **report-google-sheets:** restore accurate Elements count and redirect note in Links ([a4aeba8](https://github.com/d-zero-dev/nitpicker/commit/a4aeba8e236abea14f9e7fc5a41004168129b0b0))

### Features

- **cli:** default Resources dedupe mode on, add buildingResourceGroups phase ([5340a2a](https://github.com/d-zero-dev/nitpicker/commit/5340a2a40010e803b19c40eb84a306484aab439e))
- **cli:** keep elapsed time on completed TaskList rows ([d185e90](https://github.com/d-zero-dev/nitpicker/commit/d185e903aa867c865b574a42f1dbd44c503754df))
- **query:** add report-export streaming API and read-model computed columns ([b0cba5b](https://github.com/d-zero-dev/nitpicker/commit/b0cba5b8c62ded9c084f936c37c96eb20d601e7c))
- **query:** precompute report-time URL decomposition and resource dedupe ([33695ce](https://github.com/d-zero-dev/nitpicker/commit/33695ce1f730dc5978438857846438de9362c618))
- **report-google-sheets:** keep elapsed time on completed TaskList rows ([b706947](https://github.com/d-zero-dev/nitpicker/commit/b706947787605077b84e30c0c632a05c16150d22))
- **report-google-sheets:** migrate progress display to TaskList, fix upload gap ([98dcee2](https://github.com/d-zero-dev/nitpicker/commit/98dcee2260d3d37274f326279825552d872b7688))
- **report-google-sheets:** rewrite for large-archive streaming (fixes OOM) ([e1eb9c7](https://github.com/d-zero-dev/nitpicker/commit/e1eb9c786eb7288bc35ec146f8fb374fcca9406d))
- **report-google-sheets:** stream precomputed rows, clarify TaskList labels ([840d117](https://github.com/d-zero-dev/nitpicker/commit/840d117072f9f9c7f472d4a401de3c775dfb8882))

# [0.19.0](https://github.com/d-zero-dev/nitpicker/compare/v0.18.1...v0.19.0) (2026-08-19)

### Bug Fixes

- **cli:** address code-review findings on TaskList progress migration ([0d98a78](https://github.com/d-zero-dev/nitpicker/commit/0d98a7889dca1b69c9846c3fefff3403a1f526c0)), closes [#294](https://github.com/d-zero-dev/nitpicker/issues/294) [#294](https://github.com/d-zero-dev/nitpicker/issues/294)
- **crawler:** compute page body hash once per page instead of twice ([f2fbda5](https://github.com/d-zero-dev/nitpicker/commit/f2fbda5246c6abf941d9b9f0b0174e398190cc7f))
- **crawler:** route self-healing and session notices away from bare console.\* ([deb5684](https://github.com/d-zero-dev/nitpicker/commit/deb5684b2f1df748e912359d93eb872230cb9858))
- **release:** include @nitpicker/types in the v0.18.1 version bump ([7017420](https://github.com/d-zero-dev/nitpicker/commit/70174203d67ab040d49f3a84f73f143fcbae6e7d))
- **viewer:** avoid self-shadowing Error in technology-star-chart story ([bd98a64](https://github.com/d-zero-dev/nitpicker/commit/bd98a648f813c5fbefe7e8dc310fdc4641e94d33))

- refactor(cli)!: use await using for archive/orchestrator lifecycle ([02b2722](https://github.com/d-zero-dev/nitpicker/commit/02b272265f7c6f561492e1133d252e4e1926dadf))
- feat(core)!: implement Symbol.asyncDispose on Nitpicker ([8f90ff1](https://github.com/d-zero-dev/nitpicker/commit/8f90ff108eb692e65bd940fb755fed6b6d0f2eb8))
- feat(crawler)!: implement Symbol.asyncDispose for archive lifecycle ([de60624](https://github.com/d-zero-dev/nitpicker/commit/de60624e08fcd3d6ad9b2da6d7f146077247898e))
- feat(crawler)!: replace Wappalyzer-only page_tags with technology detection ([4b81a47](https://github.com/d-zero-dev/nitpicker/commit/4b81a4793db36e898fd3f0d3f3c53dd7cecab4eb))

### Features

- **cli:** eliminate silent stretches and lazy-load command implementations (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([cd20a67](https://github.com/d-zero-dev/nitpicker/commit/cd20a67ba2bec72e2812c8854ac4085b2323a133))
- **cli:** expand viewer read model build into individual TaskList rows ([c9567a3](https://github.com/d-zero-dev/nitpicker/commit/c9567a3a37890952173895852c67f0b506a3aaad))
- **cli:** fail fast when puppeteer diverges from beholder's install ([93bcb41](https://github.com/d-zero-dev/nitpicker/commit/93bcb418df5fdb9921aef3acb8fc7c202216df47))
- **cli:** migrate crawl/viewer-build progress display to dealer TaskList ([15ea441](https://github.com/d-zero-dev/nitpicker/commit/15ea441ba330fb27619f52a543c1e280f4d41809))
- **cli:** show viewer read model build phase/progress on one Lanes line ([#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([b41c868](https://github.com/d-zero-dev/nitpicker/commit/b41c868f89b221eb12c53a4bdbd2310b718321ea))
- **core:** forward onExtractProgress through Nitpicker.open (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([5cd2c0e](https://github.com/d-zero-dev/nitpicker/commit/5cd2c0ead5087b60ce7f2ee5853a5fdbefda765b))
- **crawler:** assert puppeteer install is shared with beholder ([5cbf0ed](https://github.com/d-zero-dev/nitpicker/commit/5cbf0edf4879c1a9c5082d02c2213417be86febd))
- **crawler:** eliminate silent stretches across archive I/O (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([eabdd07](https://github.com/d-zero-dev/nitpicker/commit/eabdd07ded4770e5db14ca6011c1e0d052c01e2a))
- **crawler:** export setup-phase label sequences for TaskList consumers ([793b952](https://github.com/d-zero-dev/nitpicker/commit/793b952d6ed31b0a76b8f4e6f509444e48aaa858))
- **crawler:** log page_tags row count before migration ([#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([5f535a7](https://github.com/d-zero-dev/nitpicker/commit/5f535a72cfbd6c1391996407bb30f0a896a68309))
- **mcp-server:** surface extract/sort progress on stderr (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([12d7b97](https://github.com/d-zero-dev/nitpicker/commit/12d7b973ee1d7acb1046eea3ef459904c530d56c))
- **query:** export VIEWER_READ_MODEL_SCHEMA_VERSION from the package root ([5332eb5](https://github.com/d-zero-dev/nitpicker/commit/5332eb569d8df3f141623e7e983a619196af1925))
- **query:** move viewer read model build to a worker thread (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([c9fbc69](https://github.com/d-zero-dev/nitpicker/commit/c9fbc6903f3edfb8edd78f81aab91530a683da8f))
- **query:** report phase/progress signals during read model builds ([#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([75317d7](https://github.com/d-zero-dev/nitpicker/commit/75317d7d89fe578f59c4b84eeaca498f97482cf1))
- **report-google-sheets:** renumber page-list columns for custom elements ([5d601e0](https://github.com/d-zero-dev/nitpicker/commit/5d601e0ce6405495cc730339d548d641af2c51b7))
- **report-google-sheets:** surface archive extraction progress (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([0e99c8c](https://github.com/d-zero-dev/nitpicker/commit/0e99c8c2b06a5ef4684a999a0b4af7a78ce91217))
- **viewer:** add /technologies screen and technology drill-downs ([9bd1dad](https://github.com/d-zero-dev/nitpicker/commit/9bd1dad6ef57332d832b6ca2330f05166a346480))
- **viewer:** add a Fetching story for TopBar loading indicator ([e4e8e02](https://github.com/d-zero-dev/nitpicker/commit/e4e8e02a8c9e561f27ee2c814a44a11533930b97))
- **viewer:** add Storybook for presentational components ([80f5255](https://github.com/d-zero-dev/nitpicker/commit/80f5255ca3d270b3485f5ebafaff935ec30f73a7))
- **viewer:** add Storybook stories for the new presentational components ([4bbef0d](https://github.com/d-zero-dev/nitpicker/commit/4bbef0d9205bc24f9c30e4f77e479beca4019781))
- **viewer:** componentize views and improve table/tree UX ([096f6fd](https://github.com/d-zero-dev/nitpicker/commit/096f6fd89887733587829c84eb4e3834ffdd89a8))
- **viewer:** migrate table components to TanStack Table v9 native API ([462d999](https://github.com/d-zero-dev/nitpicker/commit/462d999f8686e00c1b522e0dde230f43e79ad6db))
- **viewer:** observe cold-connection archive extraction and URL sort (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([1e46c67](https://github.com/d-zero-dev/nitpicker/commit/1e46c67820f31c737e8090600a0452416c62de7a))

### BREAKING CHANGES

- requires Node >=24.11.

crawl/analyze/viewer-build/diff commands replace their try/finally
close() blocks with `await using`, relying on the dispose
implementations added to CrawlerOrchestrator, Nitpicker, and Archive.

formatCliError now unwraps SuppressedError (thrown when a body error
and a disposal error occur together) so both underlying causes are
printed instead of the generic disposal message.

- requires Node >=24.11.

Delegates to the wrapped archive's close(), enabling `await using
nitpicker = await Nitpicker.open(...)` instead of a manual try/finally.

- requires Node >=24.11 for native Explicit Resource
  Management (`using`/`await using`) support.

ArchiveAccessor (and, via polymorphism, Archive) and CrawlerOrchestrator
now implement `Symbol.asyncDispose`, delegating to their existing
close()/garbageCollect() logic. Callers can use `await using` instead
of a manual try/finally around teardown.

- `page_tags` is removed outright in favor of two new
  tables: `technology_signals` (raw per-signal evidence, one row per
  signal) and `page_technologies` (noisy-OR confidence-combined roll-up,
  one row per page x technology). Existing archives are converted via a
  read-time migration (`migrate-page-tags-to-page-technologies.ts` for
  0.13+ archives, a special case in `retarget-legacy-fk-tables.ts` for the
  0.10->0.13 upgrade path) that drops `page_tags` after conversion.
  `Page.getTags()` and the `TagsSummary`/`TagInventoryEntry` types are
  removed along with it; use `Page.getTechnologySignals()` /
  `Page.getPageTechnologies()` instead.

Also adds a post-crawl JS license-comment scan (`scanJsResourcesForTechnologySignals`)
that re-fetches the leading bytes of not-yet-scanned internal JS
resources to detect technologies whose signature lives in the JS body
rather than the HTML — a distinct "post-crawl network enrichment"
category from the existing post-hoc-marking and backfill patterns,
since it is the only step that performs network I/O after the crawl
itself finishes. Each resource is scanned at most once (recorded in
`technology_js_scan_cache`), and a match folds into every page that
references the resource by recombining that page's full signal set
under the same Scoped-Replace invariant `insertTechnologies` uses.

Also detects Web Components (custom elements, tag names containing a
hyphen and not one of the 8 reserved SVG/MathML names) within the main
content region, at the same grain as the existing button/table/etc.
categories (`page_main_content_custom_elements`, `main_content_custom_element_count`).

## [0.18.1](https://github.com/d-zero-dev/nitpicker/compare/v0.18.0...v0.18.1) (2026-08-12)

### Bug Fixes

- **crawler:** close two more demotion sites the /code-review pass on bf75031 found ([69c3597](https://github.com/d-zero-dev/nitpicker/commit/69c35978d1b749a8b56db86704405dacc5beb12f))
- **crawler:** guard is_external against demotion on an already-scraped internal page ([bf75031](https://github.com/d-zero-dev/nitpicker/commit/bf75031e4ce66056e1241ba39940dca2e68c8034))
- **query:** exclude out-of-scope pages from the directory tree ([56a2c6b](https://github.com/d-zero-dev/nitpicker/commit/56a2c6b8fc83965165f76848a7221d754d63b5e8))

# [0.18.0](https://github.com/d-zero-dev/nitpicker/compare/v0.17.0...v0.18.0) (2026-08-11)

### Features

- **cli:** expose --dedupeCapEventId on query pages ([1187ca8](https://github.com/d-zero-dev/nitpicker/commit/1187ca8901eb8ec1c093ade0b4b0469a57ce9d30))
- **mcp-server:** expose dedupeCapEventId filter on list_pages ([e4ddbf2](https://github.com/d-zero-dev/nitpicker/commit/e4ddbf29b6b914734ab5003141b21a144c8a3d31))
- **query:** add dedupeCapEventId filter and per-event derived fields ([95dae90](https://github.com/d-zero-dev/nitpicker/commit/95dae904d604eace8047a3c64be7eaaca5ec3fb7))
- **viewer:** replace Duplicate Clusters view with Crawl Suppression ([7c173ef](https://github.com/d-zero-dev/nitpicker/commit/7c173efcaa14d1bddb6b6e8fd9daf30b714cb7e2))

# [0.17.0](https://github.com/d-zero-dev/nitpicker/compare/v0.16.0...v0.17.0) (2026-08-09)

### Bug Fixes

- **crawler:** normalize maxExcludedDepth to 0 when NULL in the info table ([e4501ce](https://github.com/d-zero-dev/nitpicker/commit/e4501ce56677fca54ba98f1c2343d1d0f5b23361))
- **crawler:** provision adjunct tables in insert-inventory-content-items.spec.ts ([4e769dd](https://github.com/d-zero-dev/nitpicker/commit/4e769dd37850ba73d4931e02b93a2cfee9fb129c))
- **crawler:** record exclude-matched inventory URLs as skipped pages ([6c9f30b](https://github.com/d-zero-dev/nitpicker/commit/6c9f30b4e5f154173097d13b4f0ba03d8b124104)), closes [#260](https://github.com/d-zero-dev/nitpicker/issues/260)
- **github:** move dedupe-cap.e2e.ts off the already-heaviest e2e shard ([3ad7e5d](https://github.com/d-zero-dev/nitpicker/commit/3ad7e5d0e28b5598bd10aafe5f16aade940beb0f))
- **query:** expose isDedupeCapped on PageListItem across all list paths ([4096b15](https://github.com/d-zero-dev/nitpicker/commit/4096b15f7df187e4d223801716e54fae4f6450f5))
- **viewer:** add a real isDedupeCapped column so its filter button renders ([6f8f0b3](https://github.com/d-zero-dev/nitpicker/commit/6f8f0b3147283c5d2606dedee59fbbe0077c43f4))

### Features

- **cli:** default-enable --dedupe-cap and expose --isDedupeCapped on query pages ([7b31a4c](https://github.com/d-zero-dev/nitpicker/commit/7b31a4c0f8b77280d70e5a8007d6129605ba4f57))
- **cli:** restructure --help output with usage lines, flag groups, and sub-command help ([d9fe791](https://github.com/d-zero-dev/nitpicker/commit/d9fe7911df4d8c441ba66e5e648e9e47ea8ecf51))
- **crawler:** add content_items.dedupe_cap_event_id for post-hoc trap marking ([b59fb17](https://github.com/d-zero-dev/nitpicker/commit/b59fb1720a61d741459e581a30035db66cacc957))
- **mcp-server:** expose isDedupeCapped on list_pages/get_page_detail ([41e0090](https://github.com/d-zero-dev/nitpicker/commit/41e0090b3b595ea6a8fb8983b6534cff78e13d69))
- **query:** mark dedupe-cap trap pages after the fact via viewer-build ([73eaaeb](https://github.com/d-zero-dev/nitpicker/commit/73eaaeb7d8d6b9ae59ec8880aface0570a19d1bc))
- **query:** return exclude_skipped from inventory-runs listings ([6e68284](https://github.com/d-zero-dev/nitpicker/commit/6e682843a733c1bedaa06fe704ce30b92d300a95)), closes [#260](https://github.com/d-zero-dev/nitpicker/issues/260)
- **query:** surface crawl exclude settings in SummaryResult ([2f87e01](https://github.com/d-zero-dev/nitpicker/commit/2f87e01a49589e0e7bed7b407251b44d4bcb4403))
- **viewer:** add isDedupeCapped filter and page-detail display ([962baee](https://github.com/d-zero-dev/nitpicker/commit/962baee427fb95c8333d7d2fafa7042c7b879505))
- **viewer:** display crawl exclude settings on the summary view ([e400b40](https://github.com/d-zero-dev/nitpicker/commit/e400b403bfa6756d2c114807c34687b746a41cad))

# [0.16.0](https://github.com/d-zero-dev/nitpicker/compare/v0.15.0...v0.16.0) (2026-08-07)

### Bug Fixes

- **cli:** show npx @nitpicker/cli in usage and cache hints ([95f7b27](https://github.com/d-zero-dev/nitpicker/commit/95f7b273296ded400ef5bcadb15cbeccd37a76b8))
- **crawler:** decode percent-encoded basic auth credentials before forwarding ([d4cc182](https://github.com/d-zero-dev/nitpicker/commit/d4cc1828cffd6ce9fe23bcd217740a23d1944754))
- **crawler:** fix rejected_count finalization gap, stale body_hash comparison, and gate inconsistency ([e8dcf76](https://github.com/d-zero-dev/nitpicker/commit/e8dcf76cd7b7afe1610ef4ce3dbcb3725b2376f7)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **query:** validate limit/offset and batch duplicate-cluster URL fetches ([112c6cd](https://github.com/d-zero-dev/nitpicker/commit/112c6cd6e1aaa955b712e21e70b8071a392aef24)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **repo:** forbid client info from leaking into PR body ([f57cd2b](https://github.com/d-zero-dev/nitpicker/commit/f57cd2bd8f603eb7d1108e3023b600b6e35b7373))
- **viewer:** build the e2e read model and stop retrying deterministic refusals ([5a3247a](https://github.com/d-zero-dev/nitpicker/commit/5a3247a5dec63476b13a747c3adff94166282443))
- **viewer:** show npx @nitpicker/cli in command hints ([4780b7a](https://github.com/d-zero-dev/nitpicker/commit/4780b7af01009a79b00f01501ec8921d26af2612))
- **viewer:** treat an empty ?lang= value as no filter, not zero rows ([f2a2253](https://github.com/d-zero-dev/nitpicker/commit/f2a2253b4a587f1e814d1aa6e9db9aaedb1fcf30)), closes [#252](https://github.com/d-zero-dev/nitpicker/issues/252)

### Features

- **cli:** add --dedupe-cap flags and duplicate-clusters/dedupe-cap-events subcommands ([ef46282](https://github.com/d-zero-dev/nitpicker/commit/ef4628228a8c0747655311cd3ee1eb65d31ab53b)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **cli:** fail fast when Chrome is missing before crawl/pipeline runs ([e304e30](https://github.com/d-zero-dev/nitpicker/commit/e304e30ce42dc58069deb76839ad47bb2ffbeca2))
- **crawler:** add assertChromeIsInstalled preflight check ([2462172](https://github.com/d-zero-dev/nitpicker/commit/2462172f7b1a03b157a3e14e405b8e76a72b99b0))
- **crawler:** classify redirect loops as a distinct error kind ([72d044d](https://github.com/d-zero-dev/nitpicker/commit/72d044dcbf02c544bb9ccb991224882ffbaddcc5))
- **crawler:** fix self-generating pagination URLs and add dedupe-cap soft cap ([f3d9fb8](https://github.com/d-zero-dev/nitpicker/commit/f3d9fb8cb0edece62177f168f797382ab9e3d540)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **mcp-server:** add find_duplicate_clusters and list_dedupe_cap_events tools ([e41a423](https://github.com/d-zero-dev/nitpicker/commit/e41a4230e6b8b9ba1315ef9dd8b922c642e5cbeb)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **query:** add duplicate-body-cluster and dedupe-cap-event queries ([7c5fd9a](https://github.com/d-zero-dev/nitpicker/commit/7c5fd9a3585a5a27d457871ea482aec8b32a00f9)), closes [#208](https://github.com/d-zero-dev/nitpicker/issues/208)
- **query:** exclude 404 pages from summary totals and the directory tree ([6065ba0](https://github.com/d-zero-dev/nitpicker/commit/6065ba0234c3a96a68a1c724140f9f11c6f6c720))
- **query:** OR-combine boolean/lang filters on the viewer fast path ([f98028d](https://github.com/d-zero-dev/nitpicker/commit/f98028d069f59e91d2dbed2043ea0d3faff3ee4e))
- **query:** OR-combine multi-value enum filters on the fast path ([9891406](https://github.com/d-zero-dev/nitpicker/commit/98914064e34a084cf3caa276cc59971b4856dfa4))
- **query:** serve every viewer filter/sort from the read model fast path ([89c3165](https://github.com/d-zero-dev/nitpicker/commit/89c316580fc3907ff322814e80b07628291effa9))
- **viewer:** add Duplicate Clusters view for issue [#208](https://github.com/d-zero-dev/nitpicker/issues/208) ([7cb87f1](https://github.com/d-zero-dev/nitpicker/commit/7cb87f1027d382dda36dd10c2ebee9d583d0f8d1))
- **viewer:** add redirect-loop error kind label (en/ja) ([65a55f3](https://github.com/d-zero-dev/nitpicker/commit/65a55f3e5ffe21f0888e89e1a7dcaf70cf8e0783))
- **viewer:** convert remaining boolean/lang filters from radio to OR checkboxes ([09ea0e9](https://github.com/d-zero-dev/nitpicker/commit/09ea0e9c04dc78d42437b0e1261a1098aeda8832))
- **viewer:** refuse stale read models with guidance instead of silent live fallback ([35fa0ab](https://github.com/d-zero-dev/nitpicker/commit/35fa0ab0df7f4e64434e0712c3529f22079929c8))
- **viewer:** render the inventory-seed 404 row in the summary status histogram ([6ed9f08](https://github.com/d-zero-dev/nitpicker/commit/6ed9f08e02d8d771eea3e6a97cf78ca62101d681))
- **viewer:** switch enum table filters from radio to OR checkboxes ([6a4e68e](https://github.com/d-zero-dev/nitpicker/commit/6a4e68ec420a6b1b6b4f51a421659c4075da0b5a))

# [0.15.0](https://github.com/d-zero-dev/nitpicker/compare/v0.14.0...v0.15.0) (2026-07-30)

### Bug Fixes

- **crawler:** use decimals in output-binary.spec.ts to fix CI lint ([fdfc25a](https://github.com/d-zero-dev/nitpicker/commit/fdfc25a589a8a264f7d7feeafabd00b87943cb6f))
- **github:** read the release version from lerna.json for dist-tag ([f6bf2f8](https://github.com/d-zero-dev/nitpicker/commit/f6bf2f8b5f8a5892868573c7f9113c689c9cad55))
- **query:** show directory distribution instead of single common prefix ([9429e17](https://github.com/d-zero-dev/nitpicker/commit/9429e1776b3926401ba8ab1dbb892ae0aa5168f5))

- feat(query)!: split inbound links out of getPageDetail into listInboundLinks ([e3889fc](https://github.com/d-zero-dev/nitpicker/commit/e3889fc006b9e902185b1f4cfd6009a89ac2b25c))

### Features

- **cli:** add `nitpicker cache list`/`cache clear` command ([a23b649](https://github.com/d-zero-dev/nitpicker/commit/a23b649d7f5663702af241b32ae0d2dfae4563d9))
- **cli:** add console-logs and page-console-logs query sub-commands ([4cac07e](https://github.com/d-zero-dev/nitpicker/commit/4cac07eb6070e535fea5e1f8298178c28076a693))
- **cli:** add duplicate-bodies query sub-command ([3a92818](https://github.com/d-zero-dev/nitpicker/commit/3a92818a23ab206198d2073672f80d07e6ca8cda))
- **cli:** add inbound-links query sub-command ([38ec0cf](https://github.com/d-zero-dev/nitpicker/commit/38ec0cff71bcbd04d2512b7cc3c6618f1e95300d))
- **cli:** add outages query sub-command ([bedd007](https://github.com/d-zero-dev/nitpicker/commit/bedd007cd2b5a426df9231ade4c8db32a4e09cfb))
- **cli:** backfill content_items.alias_of_id on every viewer-build run ([4226d04](https://github.com/d-zero-dev/nitpicker/commit/4226d04cd8d4373d63aaaaef145400fe58956d22))
- **cli:** warn-and-skip invalid inventory URLs instead of hard-erroring ([0883e93](https://github.com/d-zero-dev/nitpicker/commit/0883e9379b9ec1867ec31b66125a069b62cf9d0c))
- **core:** capture cluster-selection reasons during classification ([6f13726](https://github.com/d-zero-dev/nitpicker/commit/6f13726a5a9de5e25e609067662bd8f47e1eb838))
- **core:** collect ClusterReason via onClusterReason and bump page-cluster ([83a9463](https://github.com/d-zero-dev/nitpicker/commit/83a9463e81c572532bdc129c041da31414cef318))
- **crawler:** add cache-root list/clear utilities and export them ([c05aa04](https://github.com/d-zero-dev/nitpicker/commit/c05aa049e1a397e529139b81b1d9cb3969ffc29a))
- **crawler:** add content_items.alias_of_id self-referencing column ([d7e44b2](https://github.com/d-zero-dev/nitpicker/commit/d7e44b232d82f8357c47de2d43f8076ef8e56745))
- **crawler:** capture and persist console log entries per page ([31ba317](https://github.com/d-zero-dev/nitpicker/commit/31ba317bd12a36ac884bd99dcf729e52c984ee5f))
- **crawler:** compute page_meta.body_hash from masked <body> content ([c3cdbb3](https://github.com/d-zero-dev/nitpicker/commit/c3cdbb38f2cb97e4fece5526d4be893cd185bffe))
- **crawler:** detect operator network outages and pause the crawl gate ([d6f2d32](https://github.com/d-zero-dev/nitpicker/commit/d6f2d32c36e8f8b267328929c02e00ee29758c80))
- **crawler:** persist page-cluster's cluster-selection reason ([f7c72b6](https://github.com/d-zero-dev/nitpicker/commit/f7c72b68ef821003f34661636940238b780d1c18))
- **crawler:** persist page-cluster's ClusterReason per template cluster ([8054165](https://github.com/d-zero-dev/nitpicker/commit/80541658a1548a483a01f2ca2c43ef71bb1077be))
- **crawler:** warn-and-skip inventory sources, archive them, fix tar drop bug ([376bf43](https://github.com/d-zero-dev/nitpicker/commit/376bf435a54656a4dd53cc7a822e5f95efdf74e4))
- **mcp-server:** add list_console_logs and get_page_console_logs tools ([1c77b71](https://github.com/d-zero-dev/nitpicker/commit/1c77b7156a166e7374d222c54abfb059cfddb07d))
- **mcp-server:** add list_inbound_links tool ([1b7ce24](https://github.com/d-zero-dev/nitpicker/commit/1b7ce24c020c2fe28fe126f9a05894331416575a))
- **mcp-server:** add list_network_outages tool ([b932be8](https://github.com/d-zero-dev/nitpicker/commit/b932be8d7b6d5212bd3bcb643f84ded970ef6109))
- **mcp-server:** expose find_duplicate_bodies tool ([a51f852](https://github.com/d-zero-dev/nitpicker/commit/a51f852b2f1951d8071fe1972910ba0136b11c40))
- **query:** add console log read APIs and viewer read model support ([6d9304c](https://github.com/d-zero-dev/nitpicker/commit/6d9304c682028d373dbeb31c3a4de15d3e8acc66))
- **query:** add findDuplicateBodies and body_hash backfill ([bd1f87f](https://github.com/d-zero-dev/nitpicker/commit/bd1f87f634c2d1dc76f4033b94adea25b2d3ae3e))
- **query:** add template cluster summary aggregation ([be388c8](https://github.com/d-zero-dev/nitpicker/commit/be388c86ecb87d6433c734bf5a48ff454585989d))
- **query:** expose cluster-selection reason on template cluster summaries ([32741fc](https://github.com/d-zero-dev/nitpicker/commit/32741fc11bfd1ab3d65095e127ae3e3d2a681ec5))
- **query:** merge URL-normalization-equivalent pages via alias_of_id ([f13797b](https://github.com/d-zero-dev/nitpicker/commit/f13797b8d62bc64b7c3565035de8142af717db25))
- **query:** read ClusterReason from page_template_cluster_reasons ([ba535e6](https://github.com/d-zero-dev/nitpicker/commit/ba535e6ecd41c227ee5229b02c10c8b1f02086b0))
- **query:** split failure attribution between site and network causes ([5cf14d1](https://github.com/d-zero-dev/nitpicker/commit/5cf14d13b7ea0cd9d0fc34c6d13b8574f38722d8))
- **query:** surface invalid_skipped and tolerate its absence on old archives ([972b8c5](https://github.com/d-zero-dev/nitpicker/commit/972b8c578e68b0d184c119bb989437fee477110d))
- **viewer:** add Console Logs view, Page Detail section, and Summary badges ([00397ad](https://github.com/d-zero-dev/nitpicker/commit/00397ad1b9d7feebb65bedfa5b65a69343647573))
- **viewer:** add dedicated inbound-links view and Page Detail count ([868bd13](https://github.com/d-zero-dev/nitpicker/commit/868bd139182129d8e17ef15cb5f178767d55f01a))
- **viewer:** add template cluster analysis view ([0529d0e](https://github.com/d-zero-dev/nitpicker/commit/0529d0ebef3ae2b44bda84910e9028647497f2ed))
- **viewer:** show cluster selection reason in the template clusters view ([8c790d2](https://github.com/d-zero-dev/nitpicker/commit/8c790d20b0c2beb01af1e0a32dc370d6c2c3fb77))
- **viewer:** show cluster-selection evidence on the template clusters view ([7db2ceb](https://github.com/d-zero-dev/nitpicker/commit/7db2cebebaa256bc4b263e9016d5ca475d08986a))
- **viewer:** show network-outage attribution in Summary and Errors views ([aa40798](https://github.com/d-zero-dev/nitpicker/commit/aa40798d71c1ec2f051a9c494a7d1314f19bada2))

### BREAKING CHANGES

- PageDetail no longer has an inboundLinks field. Use
  listInboundLinks(accessor, { url }) instead.

# [0.14.0](https://github.com/d-zero-dev/nitpicker/compare/v0.13.0...v0.14.0) (2026-07-24)

### Bug Fixes

- **core:** remove stray NUL byte from intern-key join separator ([39ce081](https://github.com/d-zero-dev/nitpicker/commit/39ce08117142e948dd39ffe6eae817a41b459dfd))
- **github:** declare main-contents.e2e.ts in the CI shard manifest ([4055b6e](https://github.com/d-zero-dev/nitpicker/commit/4055b6e05e3afd004f97b91281adbaed08136f6d))
- **repo:** assign the E2E test server a dynamic port instead of 8010 ([589f245](https://github.com/d-zero-dev/nitpicker/commit/589f24508b8a9c7d0bb07aab2f562e6abe224f7e)), closes [#162](https://github.com/d-zero-dev/nitpicker/issues/162)

- feat(cli)!: promote --main-content-selector to a crawl-time option ([99425cc](https://github.com/d-zero-dev/nitpicker/commit/99425cc57b776e8df15e9ef25e7a8ade653b7a0f))
- feat(crawler)!: extract beholder main-content data into core schema ([4864b8a](https://github.com/d-zero-dev/nitpicker/commit/4864b8a10453867204a23ecba3b0601726cb914b))
- refactor(core)!: drop analyze-main-contents from standard plugin list ([fe2beb4](https://github.com/d-zero-dev/nitpicker/commit/fe2beb4357ae853abb74e4ff41c002a5d1546c85))
- refactor(repo)!: remove analyze-main-contents package ([dbdf155](https://github.com/d-zero-dev/nitpicker/commit/dbdf15569551a4d015fa1bd4836ec68b874a87ac))

### Features

- **cli:** add --templates flag for DOM-structure page classification ([5bdc870](https://github.com/d-zero-dev/nitpicker/commit/5bdc870cce4240bb383b77f60b5db6ec3039707f))
- **core:** add DOM-structure template classification ([50d631a](https://github.com/d-zero-dev/nitpicker/commit/50d631aa19b5cbb9ae9acd52c0d11c23855b5d7e))
- **crawler:** add page_templates SQL table for --templates classification ([a2a5772](https://github.com/d-zero-dev/nitpicker/commit/a2a5772267446aa4e80f830bc1159b33415a3c89))
- **mcp-server:** add get_page_main_contents tool ([977b152](https://github.com/d-zero-dev/nitpicker/commit/977b1523dfc8e4e2cc997b1267cec75d479da49a))
- **query:** expose main-content data through getPageMainContents and list views ([f0e3f67](https://github.com/d-zero-dev/nitpicker/commit/f0e3f67ff03b9be4a727f2cf2b712602eeb6f2f5))
- **query:** expose templateKey on page-list/detail reads and support filtering ([e631305](https://github.com/d-zero-dev/nitpicker/commit/e631305cd435ba4b1cc0068f3aa70894bb3242ed))
- **query:** let the viewer_pages fast path resolve a directory filter ([0f3b9bd](https://github.com/d-zero-dev/nitpicker/commit/0f3b9bdfb790be80d5711b5a98da9df26598ce8e))
- **query:** track html-only page counts in the directory-tree read model ([5ba6d62](https://github.com/d-zero-dev/nitpicker/commit/5ba6d62daa963727e2927457ba68ff9ad8b93367))
- **repo:** add migrate-to-0.14 script for the viewer read model rebuild ([f0530ba](https://github.com/d-zero-dev/nitpicker/commit/f0530ba85508f8310b9d289e8f066bc690be0515))
- **report-google-sheets:** add main-content columns to page list sheet ([b6b2ae6](https://github.com/d-zero-dev/nitpicker/commit/b6b2ae6c99dc5f16f17f3eb7ee2c262a3ec68e71))
- **viewer:** add collapse-to-depth and sort-order controls to directory tree ([8e60549](https://github.com/d-zero-dev/nitpicker/commit/8e605496698b5cfb131bd4088154b3022172b759))
- **viewer:** add directory tree UI ([ff8e369](https://github.com/d-zero-dev/nitpicker/commit/ff8e36932ea13f57d05c5c6ebf7c3022028e39dd)), closes [#156](https://github.com/d-zero-dev/nitpicker/issues/156) [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **viewer:** add folder icons and move expand arrow to row end ([51f2492](https://github.com/d-zero-dev/nitpicker/commit/51f2492477d641345a710cb1b6b1822d9f43db89))
- **viewer:** add templateKey column and filter to the Pages list ([789b2e8](https://github.com/d-zero-dev/nitpicker/commit/789b2e83f40341b8dd8e4c07d4e4ee907e0a4f86))
- **viewer:** show a directory-filter notice above the Pages table ([2d737e4](https://github.com/d-zero-dev/nitpicker/commit/2d737e46073ecef56e22d3c47ca81bf86ed10189))
- **viewer:** show main-content columns, sorting, and detail section ([2937af3](https://github.com/d-zero-dev/nitpicker/commit/2937af3d4da44ede205687ceee9a5ea52e433f4b))
- **viewer:** simplify directory tree to a single pane, delegate pages to /pages ([9b5ba00](https://github.com/d-zero-dev/nitpicker/commit/9b5ba00e388fa35cd2381166dafe88da076697c7))

### BREAKING CHANGES

- `nitpicker analyze --main-content-selector` and
  `nitpicker pipeline --main-content-selector` (as an analyze option) no
  longer exist. Use `nitpicker crawl --main-content-selector` (or
  `pipeline`'s own crawl-time flag of the same name) instead.
- page_meta gains 17 new columns and 8 new adjunct
  tables are created on next archive open; existing archives are
  migrated additively (no REQUIRED_FORMAT_VERSION change).
- NitpickerConfig no longer accepts a
  '@nitpicker/analyze-main-contents' override — the plugin is gone
  (see the analyze-main-contents package removal).
- @nitpicker/analyze-main-contents is deleted with no
  compatibility shim. Beholder 4.0.0 now extracts the same main-content
  metrics during crawling, promoted into the core page schema instead of
  a post-hoc analyze plugin.

# [0.13.0](https://github.com/d-zero-dev/nitpicker/compare/v0.12.0...v0.13.0) (2026-07-21)

### Bug Fixes

- **analyze-markuplint:** stop concatenating position onto violation url ([47d9d9c](https://github.com/d-zero-dev/nitpicker/commit/47d9d9c9b415c9b3618c724d46bc7fbc8a310dcb)), closes [#225](https://github.com/d-zero-dev/nitpicker/issues/225)
- **analyze-textlint:** stop concatenating position onto violation url ([b0e4e75](https://github.com/d-zero-dev/nitpicker/commit/b0e4e75fddadb5130edd365d72d9bee6db90027c)), closes [#225](https://github.com/d-zero-dev/nitpicker/issues/225)
- chain populate-migration into crawler write path and reader spec ordering ([e9cc84e](https://github.com/d-zero-dev/nitpicker/commit/e9cc84e6054cb5596fc63db0a6ebb83af78eb95a)), closes [#196](https://github.com/d-zero-dev/nitpicker/issues/196)
- **cli:** unconditionally rebuild the viewer read model on crawl completion ([55e8d0a](https://github.com/d-zero-dev/nitpicker/commit/55e8d0a14c1d9a194a9ec4d1ba39531bd1543041))
- **crawler:** clear a page's resource_ref_edges on every re-scrape ([4c851b0](https://github.com/d-zero-dev/nitpicker/commit/4c851b0ed399859f7564f47e22b696543c888ecb))
- **crawler:** drop hex literal letters from phase 6-b sources to satisfy CI lint ([5934a2e](https://github.com/d-zero-dev/nitpicker/commit/5934a2e9015c39e8ee46509a0dd3c4a0a63a35b4))
- **crawler:** fix 3 real-data migration bugs and add resource blob routing ([eab6e6b](https://github.com/d-zero-dev/nitpicker/commit/eab6e6b40e012a28407fa580def527f31457a13d)), closes [#197](https://github.com/d-zero-dev/nitpicker/issues/197) [#116](https://github.com/d-zero-dev/nitpicker/issues/116)
- **crawler:** fix review findings in the entity-table write/read paths ([c0591ae](https://github.com/d-zero-dev/nitpicker/commit/c0591ae19a97c34cfb37d0d7f9c1c7a28f3fe4c4))
- **crawler:** heal previously-failed resources on a later successful fetch ([fb8531d](https://github.com/d-zero-dev/nitpicker/commit/fb8531d8eaf501ac570bd2a6eaba677254fd7f0f))
- **crawler:** repair legacy corrupted violation urls and store line/col ([4c4e1c2](https://github.com/d-zero-dev/nitpicker/commit/4c4e1c24bee918873ee3275ad181653a9a3bdbd7)), closes [#225](https://github.com/d-zero-dev/nitpicker/issues/225)
- **crawler:** resolve unreachable JSDoc {[@link](https://github.com/link)} references ([bc72ac5](https://github.com/d-zero-dev/nitpicker/commit/bc72ac5af0176dc18ccf11c455a23fa609eba493))
- **crawler:** retarget remaining read paths and fix write-path regressions ([ae4ed38](https://github.com/d-zero-dev/nitpicker/commit/ae4ed38ffbb59d0134a5bf4b28fd4f8dc96c8b0f))
- **crawler:** stabilise 0.13 populate against re-crawl, HTML BLOB deadlock, and migrator edge cases ([13f612e](https://github.com/d-zero-dev/nitpicker/commit/13f612e1af8348f92777db15f258c32f8d2f3cea))
- **crawler:** stop assuming a contiguous id range in checkUrlRoundTrip ([6ee5e9f](https://github.com/d-zero-dev/nitpicker/commit/6ee5e9f9da036630f5ea7d4dc1342e9e9535b986))
- **crawler:** tighten assert-phase6-populated types for CI build ([3a3c1f0](https://github.com/d-zero-dev/nitpicker/commit/3a3c1f0888f14e0b7225283ced8ccc57aab19163))
- **deps:** update dependency @hono/node-server to v2 ([c620ff6](https://github.com/d-zero-dev/nitpicker/commit/c620ff69b01058dc22e5c71b69b9598b38042ca3))
- **deps:** update dependency @hono/node-server to v2.0.8 ([#188](https://github.com/d-zero-dev/nitpicker/issues/188)) ([12158ed](https://github.com/d-zero-dev/nitpicker/commit/12158ed4ead4da406405536bbe81b8e1beae3049))
- **deps:** update dependency @tanstack/react-query to v5.101.2 ([#170](https://github.com/d-zero-dev/nitpicker/issues/170)) ([d88c73d](https://github.com/d-zero-dev/nitpicker/commit/d88c73dc9edddc4d3b9d2b5b6d22a7ad8992541c))
- **deps:** update dependency @tanstack/react-virtual to v3.14.4 ([6967bc7](https://github.com/d-zero-dev/nitpicker/commit/6967bc7d5a471687d071313d2599b9ad44d9d16d))
- **deps:** update dependency @tanstack/react-virtual to v3.14.5 ([#180](https://github.com/d-zero-dev/nitpicker/issues/180)) ([3fb0993](https://github.com/d-zero-dev/nitpicker/commit/3fb0993042ea39adbaf378a714c1ba0ad47deba5))
- **deps:** update dependency @tanstack/react-virtual to v3.14.6 ([#223](https://github.com/d-zero-dev/nitpicker/issues/223)) ([afdb582](https://github.com/d-zero-dev/nitpicker/commit/afdb58224ec91bde91ab682e14cddb36dc0a376b))
- **deps:** update dependency fs-extra to v11.3.6 ([#134](https://github.com/d-zero-dev/nitpicker/issues/134)) ([f30d42e](https://github.com/d-zero-dev/nitpicker/commit/f30d42ef4242026a8b99e160cd90ac8d21cefc7b))
- **deps:** update dependency hono to v4.12.28 ([a251de2](https://github.com/d-zero-dev/nitpicker/commit/a251de25551f372aae6ae58d50ef4a3aa6a6191c))
- **deps:** update dependency hono to v4.12.29 ([#219](https://github.com/d-zero-dev/nitpicker/issues/219)) ([b9244a6](https://github.com/d-zero-dev/nitpicker/commit/b9244a651e34d378e248c737c6f0e4602f9b66a4))
- **deps:** update dependency hono to v4.12.30 ([3f74d63](https://github.com/d-zero-dev/nitpicker/commit/3f74d631b64d2ea9f59eae73cbe2c6fc73a37aaa))
- **deps:** update dependency knex to v3.3.0 ([#160](https://github.com/d-zero-dev/nitpicker/issues/160)) ([959bf10](https://github.com/d-zero-dev/nitpicker/commit/959bf10129a3a7e72670b600779171567a464772))
- **deps:** update dependency react-router to v8.1.0 ([c39397a](https://github.com/d-zero-dev/nitpicker/commit/c39397a9b035547ba0e907cd9412f3715e19c6f5))
- **deps:** update dependency react-router to v8.2.0 ([#213](https://github.com/d-zero-dev/nitpicker/issues/213)) ([9d2cb3e](https://github.com/d-zero-dev/nitpicker/commit/9d2cb3edd57b76f4abe0afe4bd77927258e00d66))
- **deps:** update dependency tar to v7.5.17 ([#135](https://github.com/d-zero-dev/nitpicker/issues/135)) ([bf98d5c](https://github.com/d-zero-dev/nitpicker/commit/bf98d5cab1604ca9f2668472428d86aa02bac985))
- **deps:** update dependency tar to v7.5.19 ([#171](https://github.com/d-zero-dev/nitpicker/issues/171)) ([7306b08](https://github.com/d-zero-dev/nitpicker/commit/7306b0804d96eb9c966ed3edec83650eea129941))
- **deps:** update dependency tar to v7.5.20 ([852aa36](https://github.com/d-zero-dev/nitpicker/commit/852aa363219ca213a51716600fd77f71c15c5d3a))
- populate 0.13 tables at every crawl-end site (not just write()) ([8126bde](https://github.com/d-zero-dev/nitpicker/commit/8126bde81c76f023339ad03c7d02f988934fc6da))
- populate 0.13 tables at resume() crawl end ([87fbd42](https://github.com/d-zero-dev/nitpicker/commit/87fbd4265363ff5bdfe6d4ae7d927a7fdc5fbcd9))
- **query,viewer:** restore header-presence data on the viewer_pages fast path ([e6b2617](https://github.com/d-zero-dev/nitpicker/commit/e6b2617bb91f4e186ed4c420bcfa9f33b4b97fe5))
- **query:** accept line/col in the legacy violations backfill payload ([d4bb047](https://github.com/d-zero-dev/nitpicker/commit/d4bb047367678edaddc2e2b37c145426c82a33bc)), closes [#225](https://github.com/d-zero-dev/nitpicker/issues/225)
- **query:** address phase 6-f code-review findings ([b888c05](https://github.com/d-zero-dev/nitpicker/commit/b888c051106a8550527e638b2a4288dda26fce9e))
- **query:** avoid conflicting eslint/prettier hex-literal casing in a test ([9e06940](https://github.com/d-zero-dev/nitpicker/commit/9e069400f2433965715838b779b8ad8aec0e9db5))
- **query:** bound memory and defer indexes in viewer read-model build ([37ddad5](https://github.com/d-zero-dev/nitpicker/commit/37ddad5bb8c523422b2afed8b58095b24e9122fe))
- **query:** clamp violation pagination inputs ([bf965c6](https://github.com/d-zero-dev/nitpicker/commit/bf965c69078b365aeb139336145bb639b038e3e0))
- **query:** consolidate error-kinds sortBy validation and tie-break ([acf5532](https://github.com/d-zero-dev/nitpicker/commit/acf5532176a909c023cfe35084c6f14c1a901f26))
- **query:** propagate source column through viewer_graph_nodes fast path ([8def955](https://github.com/d-zero-dev/nitpicker/commit/8def95520f8df30adb5c5108b0a5302da7e49647))
- **query:** remove on-open opportunistic viewer read model build ([61cca63](https://github.com/d-zero-dev/nitpicker/commit/61cca63899c3650001fb4f622702b4ca52c287c1)), closes [#112](https://github.com/d-zero-dev/nitpicker/issues/112)
- **query:** reshape viewer*error_kind*\* read model to host×kind entries ([9c78662](https://github.com/d-zero-dev/nitpicker/commit/9c7866275772c76f6a341b238662a5b1fb5012a2)), closes [#106](https://github.com/d-zero-dev/nitpicker/issues/106)
- **query:** resolve unreachable JSDoc {[@link](https://github.com/link)} references ([3ad6718](https://github.com/d-zero-dev/nitpicker/commit/3ad67185a2d69ecaae1ef7ef6a810a54c283d807))
- **query:** restore \x1F URL_DELIMITER in find-duplicates and align reader specs with 0.13 API changes ([0108ef2](https://github.com/d-zero-dev/nitpicker/commit/0108ef2450cb038401547420fde1270b82016fd4))
- **query:** surface blob-routed resources instead of dropping them ([2e00331](https://github.com/d-zero-dev/nitpicker/commit/2e00331633b4286068717184135d2e52d9a7d320))
- **repo:** exclude build output from root tsconfig, fix stale docs ([a263a83](https://github.com/d-zero-dev/nitpicker/commit/a263a832b21264f10e3a79e9e2777b86fca1e95a))
- **repo:** recycle jsdom worker threads to bound migrate-to-0.13 memory ([187660b](https://github.com/d-zero-dev/nitpicker/commit/187660bf9da4aabc3540dc687dba426fb668595a))
- **report-google-sheets:** convert inline import() type to top-level import type ([7f95838](https://github.com/d-zero-dev/nitpicker/commit/7f95838f7a7a437c9d3e38f23dd8cc9ef1f3fc72))
- **report-google-sheets:** tolerate null resource URLs in the Resources sheet ([326d6bd](https://github.com/d-zero-dev/nitpicker/commit/326d6bdfab2387d062f9442e3a82e41e0f7047c8))
- **types:** add optional line/col to Violation ([e6bb583](https://github.com/d-zero-dev/nitpicker/commit/e6bb583332ed2cdf944744bd78c240eeeb2dbda3)), closes [#225](https://github.com/d-zero-dev/nitpicker/issues/225)
- **viewer:** disambiguate shared filter-popover e2e test on /broken-links ([6252b76](https://github.com/d-zero-dev/nitpicker/commit/6252b7637ba75e58ff83aba14a32155f44cc0562))
- **viewer:** honor default radio filter state ([207b0d9](https://github.com/d-zero-dev/nitpicker/commit/207b0d9f91a0599c025809e0d918e68d8df53218))
- **viewer:** make error-kinds-cache options-aware for the host×kind reshape ([53818cc](https://github.com/d-zero-dev/nitpicker/commit/53818cc046c690ed227a14e001fb2c5e7457e6d3))
- **viewer:** reproduce SQL host/kind tie-break in error-kinds-cache ([33072fa](https://github.com/d-zero-dev/nitpicker/commit/33072fab58662bce6bc53cf1f144229dbe0db940))
- **viewer:** resolve remaining lint warnings ([39637ef](https://github.com/d-zero-dev/nitpicker/commit/39637ef3fd987a962cf2201b04887affec14f915))
- **viewer:** update DuplicatesView for the /api/duplicates envelope response ([146678a](https://github.com/d-zero-dev/nitpicker/commit/146678a2ca2ac2e2486e7779a4b9e2646ede00e6))

- feat(crawler)!: drop legacy write-model tables and unify adjunct FKs on content_items ([c801014](https://github.com/d-zero-dev/nitpicker/commit/c8010147afb42230a797eecbe9929285640e0129))
- feat(query)!: normalize error-kinds aggregation to host×kind rows ([f9bd2c6](https://github.com/d-zero-dev/nitpicker/commit/f9bd2c61e5740c2a517f664191a40d8c03dc1e3f))
- feat(viewer)!: fold Headers into Pages, split Links into Broken/External Links ([aae6125](https://github.com/d-zero-dev/nitpicker/commit/aae6125556fe1dc96d6260be852c2bf15a735ced))
- feat(query)!: narrow broken links to 404, merge header checks into page lists ([bce3379](https://github.com/d-zero-dev/nitpicker/commit/bce3379eed866b121b786ff6c0801d4eb578c351))

### Features

- **cli:** add crawl-completion read model hook and viewer-build command ([4f43aa9](https://github.com/d-zero-dev/nitpicker/commit/4f43aa9da4f9f13857a09464c31e063e2b9466c4)), closes [#112](https://github.com/d-zero-dev/nitpicker/issues/112)
- **cli:** dispatch query duplicates/mismatches through fast paths (issue [#115](https://github.com/d-zero-dev/nitpicker/issues/115)) ([448f98f](https://github.com/d-zero-dev/nitpicker/commit/448f98f6696377ddbf721f47bf312d3f57a006df))
- **cli:** dispatch query error-kinds through getErrorKindsFastPath ([e01f711](https://github.com/d-zero-dev/nitpicker/commit/e01f7111d41570c5feb8766bfbcf4e02433cf96e))
- **cli:** dispatch query headers through getHeaderChecksFastPath ([a0ec06d](https://github.com/d-zero-dev/nitpicker/commit/a0ec06d426a896fcf4318cbda1dba6dfa5072a67))
- **cli:** dispatch query images through getImagesFastPath ([5604f7a](https://github.com/d-zero-dev/nitpicker/commit/5604f7ad9dfb619fdc6716c9641d4f469f8b991c))
- **cli:** dispatch query summary through getSummaryFastPath ([18da45c](https://github.com/d-zero-dev/nitpicker/commit/18da45c674cfaae7b5e2411c765ac46067e544de))
- **cli:** expose directory tree endpoints in the viewer ([cc630ae](https://github.com/d-zero-dev/nitpicker/commit/cc630aea8b0f21864c3d222898f118e240f42f01)), closes [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **cli:** link Connection Failures sample URLs to Page Detail ([340b3e0](https://github.com/d-zero-dev/nitpicker/commit/340b3e04808f23c4fe7de18cf12c59206cc11069))
- **cli:** rebuild connection failures view as sortable host×kind table ([55fe53f](https://github.com/d-zero-dev/nitpicker/commit/55fe53f9c89c5b2b0c82b954bd99849ec6388f91))
- **cli:** support limit/cursor for query resource-referrers ([545fb8b](https://github.com/d-zero-dev/nitpicker/commit/545fb8bb6643e732743b39e5db221c13943fecf4))
- **crawler:** add phase 6-a ref and header staging tables ([f78a5ef](https://github.com/d-zero-dev/nitpicker/commit/f78a5ef9c130b780c3ebf95ee3b821e1fd8fc079)), closes [#190](https://github.com/d-zero-dev/nitpicker/issues/190) [#103](https://github.com/d-zero-dev/nitpicker/issues/103) [#191](https://github.com/d-zero-dev/nitpicker/issues/191) [#192](https://github.com/d-zero-dev/nitpicker/issues/192)
- **crawler:** add phase 6-b ref-table population helpers ([1786bd4](https://github.com/d-zero-dev/nitpicker/commit/1786bd41a830369ffc7486d97b4e8595f6952cee)), closes [#191](https://github.com/d-zero-dev/nitpicker/issues/191) [#103](https://github.com/d-zero-dev/nitpicker/issues/103)
- **crawler:** add phase 6-c entity and edge tables ([c762b08](https://github.com/d-zero-dev/nitpicker/commit/c762b08810e70a604e6cc3d4b13fa0ed118ff79e)), closes [#192](https://github.com/d-zero-dev/nitpicker/issues/192) [#103](https://github.com/d-zero-dev/nitpicker/issues/103) [#193](https://github.com/d-zero-dev/nitpicker/issues/193)
- **crawler:** populate phase 6-d entity and edge tables ([4b11ca8](https://github.com/d-zero-dev/nitpicker/commit/4b11ca85e7f2c947c8e370d25dc69067c595abde))
- **crawler:** report progress from every 0.13 populate step ([3058904](https://github.com/d-zero-dev/nitpicker/commit/305890431ec266d1898562c5ad69edc5c3a1ef11))
- **crawler:** support writable Archive.connect and expose lock primitives ([5f5f6e6](https://github.com/d-zero-dev/nitpicker/commit/5f5f6e696a6486884a2dff6e46949c497d25e5e0)), closes [#112](https://github.com/d-zero-dev/nitpicker/issues/112)
- **crawler:** verify phase 6-e migration invariants ([bab23fd](https://github.com/d-zero-dev/nitpicker/commit/bab23fd9ab5408068cdc65e8d02bc6659ddeff28)), closes [#3](https://github.com/d-zero-dev/nitpicker/issues/3) [#4](https://github.com/d-zero-dev/nitpicker/issues/4) [#8](https://github.com/d-zero-dev/nitpicker/issues/8)
- **crawler:** write directly to 0.13 entity tables ([d0657d0](https://github.com/d-zero-dev/nitpicker/commit/d0657d013e4cd1d052e20fd5d812111cf627733e)), closes [#196](https://github.com/d-zero-dev/nitpicker/issues/196)
- **mcp-server:** bound and paginate get_resource_referrers ([f97b0f9](https://github.com/d-zero-dev/nitpicker/commit/f97b0f9a27ebb37be991cd3106cd03f2016cbc94))
- **mcp-server:** dispatch check_headers through getHeaderChecksFastPath ([6cf3e55](https://github.com/d-zero-dev/nitpicker/commit/6cf3e551ad95248d9b26b78d96b509c40d45d8d9))
- **mcp-server:** dispatch find_duplicates/find_mismatches through fast paths (issue [#115](https://github.com/d-zero-dev/nitpicker/issues/115)) ([a675928](https://github.com/d-zero-dev/nitpicker/commit/a6759282944de6707c5971a14ca321f0c699d58c))
- **mcp-server:** dispatch get_summary/open_archive through getSummaryFastPath ([510e781](https://github.com/d-zero-dev/nitpicker/commit/510e78161eca9a9b4ffd67a1ab0aecfa7534f5fe))
- **mcp-server:** dispatch list_images through getImagesFastPath ([190d599](https://github.com/d-zero-dev/nitpicker/commit/190d599c3a6bcaa07c9ec954c797f30d44fe355e))
- **mcp-server:** expose page header filters, align list_links docs with 404-only broken ([4123ba5](https://github.com/d-zero-dev/nitpicker/commit/4123ba597221e466ff9894fa1e7817d8095cbc9b))
- **query:** add directory tree read model and query functions ([ee0a385](https://github.com/d-zero-dev/nitpicker/commit/ee0a385191e048bd119ef64d61c5118f8d5ff185)), closes [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **query:** add listExternalLinks with destination dedup and referrer counts ([cf559a5](https://github.com/d-zero-dev/nitpicker/commit/cf559a58b00e3c3c770b4aef5df48aa3b4a58b55))
- **query:** add status filters to list queries ([1c0d038](https://github.com/d-zero-dev/nitpicker/commit/1c0d038f027c220a0c8e2f760ee30d7952ec4c8e))
- **query:** add viewer read model cache infrastructure ([a9cfd0d](https://github.com/d-zero-dev/nitpicker/commit/a9cfd0d8cede10dff6f89dffce0b2d7aba8f87ba)), closes [#112](https://github.com/d-zero-dev/nitpicker/issues/112) [#105](https://github.com/d-zero-dev/nitpicker/issues/105) [#108](https://github.com/d-zero-dev/nitpicker/issues/108)
- **query:** add viewer_anchor_facts edge read model for broken links ([#114](https://github.com/d-zero-dev/nitpicker/issues/114)) ([e53175c](https://github.com/d-zero-dev/nitpicker/commit/e53175c69d6731a5cfa894b6e7d8f26624272d9b))
- **query:** add viewer_duplicate_groups/mismatches read models (issue [#115](https://github.com/d-zero-dev/nitpicker/issues/115)) ([1866e03](https://github.com/d-zero-dev/nitpicker/commit/1866e03f78348829f57b2c9f353bae4253991afd)), closes [#119](https://github.com/d-zero-dev/nitpicker/issues/119)
- **query:** add viewer*error_kind*\* read model for /api/error-kinds (issue [#118](https://github.com/d-zero-dev/nitpicker/issues/118)) ([9fd24d7](https://github.com/d-zero-dev/nitpicker/commit/9fd24d774c89ceca4e1150353f56a82cd249e778)), closes [#139](https://github.com/d-zero-dev/nitpicker/issues/139)
- **query:** add viewer_external_links read model for fast external-link listing ([4dc5a4e](https://github.com/d-zero-dev/nitpicker/commit/4dc5a4e6b7858ea65ae3ead4c88066745670b6c7))
- **query:** add viewer_header_checks read model for /api/headers fast path ([9582754](https://github.com/d-zero-dev/nitpicker/commit/9582754f57f3e0797d2613931f048d7b2efe8c35)), closes [#119](https://github.com/d-zero-dev/nitpicker/issues/119)
- **query:** add viewer_images read model for /api/images fast path ([046a016](https://github.com/d-zero-dev/nitpicker/commit/046a01665f17e907f873c0aff3fb617b1ea887d3)), closes [epic-#103](https://github.com/epic-/issues/103) [#113](https://github.com/d-zero-dev/nitpicker/issues/113)
- **query:** add viewer_pages cursor pagination read path ([d297ef5](https://github.com/d-zero-dev/nitpicker/commit/d297ef509a4ef32bae2599944648dd96ace14e24))
- **query:** add viewer_summary read model for /api/summary (issue [#104](https://github.com/d-zero-dev/nitpicker/issues/104)) ([1ac6e22](https://github.com/d-zero-dev/nitpicker/commit/1ac6e2283577bfa67ea0365ac9ac229005ca1a22))
- **query:** build viewer read model on crawl-completion hook and on-open ([66bad5a](https://github.com/d-zero-dev/nitpicker/commit/66bad5a5d4b9ab52e10f6df567cedbdb122544a7)), closes [#112](https://github.com/d-zero-dev/nitpicker/issues/112)
- **query:** expose page source in link graph nodes ([aeeb90a](https://github.com/d-zero-dev/nitpicker/commit/aeeb90a902e254197f72c562bbbba6f4d04b588c))
- **query:** persist natural URL sort rank in the viewer read model ([dd1f343](https://github.com/d-zero-dev/nitpicker/commit/dd1f343ec16a562307030dfef9656f3c6f781ca9))
- **query:** precompute /api/pages facets and benchmark viewer_pages fast path ([a9c795c](https://github.com/d-zero-dev/nitpicker/commit/a9c795ca3ec7d17588a9d7fdee3abbcd514381e1)), closes [#148](https://github.com/d-zero-dev/nitpicker/issues/148) [#106](https://github.com/d-zero-dev/nitpicker/issues/106)
- **query:** precompute /api/resources and /api/unused-resources via a viewer_resources read model ([b6b6662](https://github.com/d-zero-dev/nitpicker/commit/b6b66620412e3f7f106b12b913c6a5de5c83b20d))
- **query:** share viewer link urls through refs ([ff5abf5](https://github.com/d-zero-dev/nitpicker/commit/ff5abf5036d317c9f29eda29ed7b6377f0736942))
- **query:** sort viewer URL ranks with an external merge sort ([703f250](https://github.com/d-zero-dev/nitpicker/commit/703f250b6f34043af851bbd7529d757c0daa83fa))
- **query:** switch phase 6-f readers to new entity tables ([e5ff302](https://github.com/d-zero-dev/nitpicker/commit/e5ff30234cd52c7bc7c1aa80704f80b0144579f6))
- **repo:** build the viewer read model as part of migrate-to-0.13 ([8f59fef](https://github.com/d-zero-dev/nitpicker/commit/8f59fef250284a1a37ba0a7a4e9b2cc627bfca82))
- **repo:** make migrate-to-0.13 resumable across process kills ([65814d4](https://github.com/d-zero-dev/nitpicker/commit/65814d49c179da7896417dd5a5c42a26de333eea))
- **repo:** move analysis violations to sql ([3cec379](https://github.com/d-zero-dev/nitpicker/commit/3cec379d6d79696924a98960368ed30109b41fdb))
- **repo:** precompute isolated and graph viewer reads ([577cce6](https://github.com/d-zero-dev/nitpicker/commit/577cce6d13c583a1b0224a3bb55b50bff722420b))
- **repo:** print total elapsed time on migrate-to-0.13 completion ([5dee619](https://github.com/d-zero-dev/nitpicker/commit/5dee6194f0d4530dc04c9d230425fbb1eae7651e))
- **repo:** wire progress reporting into migrate-to-0.13 ([012d798](https://github.com/d-zero-dev/nitpicker/commit/012d7984bb310a6daf5acb4dd5efcf31b0f86b61))
- **viewer:** add /api/headers route for the viewer_header_checks fast path ([689f83a](https://github.com/d-zero-dev/nitpicker/commit/689f83ad1b42c6ca82709caa4e4e86aea89b375c)), closes [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **viewer:** add spreadsheet table controls ([ba2ca5d](https://github.com/d-zero-dev/nitpicker/commit/ba2ca5d2b314fbba724ef044dc6bb7df64f9f4c3))
- **viewer:** color network graph nodes by source with legend ([8f37bec](https://github.com/d-zero-dev/nitpicker/commit/8f37becda43958d5d1ba53ab2c7916d135266863)), closes [#117](https://github.com/d-zero-dev/nitpicker/issues/117) [#117](https://github.com/d-zero-dev/nitpicker/issues/117)
- **viewer:** dedupe External Links by destination, show referrers on Page Detail ([d1cf5a6](https://github.com/d-zero-dev/nitpicker/commit/d1cf5a69799ca12d6f304afc702b62a73ca8b737))
- **viewer:** dispatch /api/duplicates and /api/mismatches through fast paths (issue [#115](https://github.com/d-zero-dev/nitpicker/issues/115)) ([2039ed3](https://github.com/d-zero-dev/nitpicker/commit/2039ed3d71d56ea85cc3ae413bd6a5a9a5a1ce90))
- **viewer:** dispatch /api/images through getImagesFastPath ([dfc7142](https://github.com/d-zero-dev/nitpicker/commit/dfc71425fddcc51354c30f982129dabe4e25bbc1)), closes [#113](https://github.com/d-zero-dev/nitpicker/issues/113)
- **viewer:** dispatch /api/resources and /api/unused-resources through the viewer_resources fast path ([850d423](https://github.com/d-zero-dev/nitpicker/commit/850d42390357861ce0e4d96976fc7c177d145e85))
- **viewer:** route /api/pages through viewer_pages fast path with fallback ([79450ee](https://github.com/d-zero-dev/nitpicker/commit/79450ee0b515b9b7944826b90de3f5519d3a5763))
- **viewer:** route broken links through the viewer_anchor_facts fast path ([d619c4a](https://github.com/d-zero-dev/nitpicker/commit/d619c4a04c9968906002d7e76b0e6a686213fda1))
- **viewer:** route external links through the viewer_external_links fast path ([986119e](https://github.com/d-zero-dev/nitpicker/commit/986119eea63125bf5c189529a031fb43a6113adf))
- **viewer:** serve /api/error-kinds through the viewer*error_kind*\* fast path ([043755e](https://github.com/d-zero-dev/nitpicker/commit/043755e0668b12ef48138656f903bd92e096b552))
- **viewer:** serve /api/summary through the viewer_summary fast path ([68e72bf](https://github.com/d-zero-dev/nitpicker/commit/68e72bfa9675eb6ca6650b6630a0e66dae18b806))
- **viewer:** show Lanes progress and cache the URL sort to disk ([211a61f](https://github.com/d-zero-dev/nitpicker/commit/211a61f77654bd7270ffb673d9b9ecc47a176eac))
- **viewer:** stop running the startup URL sort when the read model is current ([cb30dee](https://github.com/d-zero-dev/nitpicker/commit/cb30dee37c87bf1bd9d7a5bd5663a599e1eae085))
- **viewer:** swap page detail link order and surface 200-item cap ([fd54b50](https://github.com/d-zero-dev/nitpicker/commit/fd54b5036ae35ce29140b733c1d33040d78ea27c))
- **viewer:** unify status filters across table views ([6bc48de](https://github.com/d-zero-dev/nitpicker/commit/6bc48dec41e33a3686f89961b460eb28c49e3519))

### Performance Improvements

- **query:** remove duplicate sortUrl call in buildUrlRanks ([a1a06b3](https://github.com/d-zero-dev/nitpicker/commit/a1a06b3a2bc50a90315ce10a4bf204f2b7b3db7b))

### BREAKING CHANGES

- fresh archives no longer contain the legacy `pages` /
  `anchors` / `images` / `resources` / `resources-referrers` tables, and
  `scripts/migrate-to-0.13.mjs` now finishes the format cut: it rebuilds
  `page_html_ref` / `page_tags` / `page_jsonld` / `page_errors` /
  `analysis_violations` so their FK declarations point at
  `content_items(id)` (SQLite has no ALTER TABLE DROP CONSTRAINT), drops
  the legacy tables, and asserts `PRAGMA foreign_key_check` is clean
  before repacking. Archives migrated by an older script revision must be
  re-migrated from their pre-0.13 input.

Details:

- extract the adjunct DDL (page*errors / crawl_errors / page_tags /
  page_jsonld / inventory_runs / analysis*_ / page*html*_) into
  createAdjunctTables, shared by initSchema and the migration script so
  the two provisioning paths can no longer drift — per-table DDL copies
  in the lazy runtime migrations are exactly how migrated archives ended
  up with stale `REFERENCES pages(id)` declarations
- retargetLegacyFkTables stages rows with CREATE TABLE AS SELECT \*,
  recreates each table via createAdjunctTables, and copies rows back
  using the recreated table's own column list (pragma_table_info) so a
  column the canonical DDL has but the input archive lacks fails loudly
  instead of dropping data silently
- dropLegacyTables requires PRAGMA foreign_keys = OFF (asserted at
  runtime): the pages.redirectDestId self-FK makes an enforced DROP's
  implicit DELETE fail nondeterministically on row order, and skipping
  the implicit DELETE truncates whole b-trees instead of deleting rows
  one by one
- ensureLegacySourceColumns (script-local) replaces the deleted
  migratePagesResourcesSource for inputs predating crawl --inventory,
  because the entity populate SELECTs pages.source / resources.source
- fix four reads that still targeted legacy tables and were dead or
  broken since the writer switch: getPageCount, getPageSourceByUrl,
  getResourceUrlList (always empty on fresh archives) and
  replaceAnalysisViolations (threw "could not resolve page URL" for
  every violation, breaking `nitpicker analyze`); URL resolution is now
  chunked to stay under SQLite's bound-parameter limit
- delete the six lazy runtime migrations (page_errors / crawl_errors /
  html-blob / analysis_violations / inventory_runs /
  pages-resources-source): assertCompatibleVersion rejects every archive
  older than the current format before they could run, so their
  hasTable('pages') guards made them permanently unreachable
- initSchema now gates only the one-shot PRAGMAs + info creation on the
  info sentinel and always runs the idempotent ref / entity / adjunct
  DDL groups, so a crash between the groups self-heals on the next
  writer connect instead of bricking the stub with "no such table"
- rename PHASE_6B_CONTENT_TYPE_RULES to CONTENT_TYPE_RULES and replace
  the "0.13-N populate must run first" error labels with the actual
  populate function names

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>

- ErrorKindsResult is now { items, total, facets }
  instead of { total, channelSource, groups }. ErrorKindGroup and
  ErrorKindHost are removed in favor of ErrorKindEntry and
  ErrorKindFacets. Sample URLs are capped per host×kind pair (not per
  kind) with an overflowedCount for anything beyond the cap. Adds
  host/kind/sortBy/sortOrder/limit/offset filtering, validating sortBy
  against a fixed set of fields so an out-of-range value falls back to
  count-desc instead of crashing.
- the standalone "Headers" and "Page Links" views/nav items
  are removed. Security-header presence (CSP/X-Frame-Options/
  X-Content-Type-Options/HSTS) is now shown as four columns on the Pages
  view, with matching filter/sort controls wired to /api/pages. Per-page
  status/referrers/redirect-from now live on the Page Detail view instead
  of Page Links; Page Detail also surfaces isSkipped/skipReason for
  excluded URLs. The combined "Links" view (broken/external toggle) is
  replaced by two dedicated views, "Broken Links" and "External Links",
  sharing a new LinkListView component instead of duplicating the table
  wiring. referrer-count-cache.ts is removed along with the page-links
  route it backed.

The e2e fixture now seeds one 404 page and one external link so the new
Broken/External Links views have non-empty data to exercise.

- listLinks' broken judgment is now strictly canonical
  status = 404 (previously >= 400 or no status), so 403/5xx/excluded
  destinations no longer count as broken. listPageLinks and its
  PageLinkEntry/ListPageLinksOptions/PaginatedPageLinkList types are removed
  (no remaining consumer). listPages/listPagesByTag/listPagesByJsonLdType now
  compute hasCSP/hasXFrameOptions/hasXContentTypeOptions/hasHSTS via SQL
  instead of transferring the raw responseHeaders blob to JS. getPageDetail
  gains isSkipped/skipReason so a URL's exclusion reason is still
  discoverable now that listPageLinks is gone.

New @nitpicker/query/header-presence subpath exports HEADER_PRESENCE_KEYS
as the single source of truth for the tracked header set.

# [0.12.0](https://github.com/d-zero-dev/nitpicker/compare/v0.11.0...v0.12.0) (2026-07-01)

### Bug Fixes

- **crawler,query,cli:** drop inventory_runs.source_file_path column ([5514e59](https://github.com/d-zero-dev/nitpicker/commit/5514e5959ac4d33b57a5f45a430c3c58857ceda7))
- **crawler:** avoid requeueing roots on retry-failed ([dcb1702](https://github.com/d-zero-dev/nitpicker/commit/dcb17028d20b43d0846586a7ab5c3cd56e06b870))
- **crawler:** capture page.url() on scrapeStart's error-return path so JS-redirect rescue fires ([7496a1c](https://github.com/d-zero-dev/nitpicker/commit/7496a1cb56faad0b7989e6a83668a148fb9cf9d4))
- **crawler:** include inventory-seed rows in strict pending even without anchors ([82f866a](https://github.com/d-zero-dev/nitpicker/commit/82f866abd8df7463bad219eb8dfdae094c0851d2))
- **crawler:** inventory source labeling and large-list performance ([6c96584](https://github.com/d-zero-dev/nitpicker/commit/6c965845d842c0706e4e91c111837abd8d8222a7))
- **crawler:** keep HEAD-resolved redirect chain when puppeteer goto returns null ([f3c5c91](https://github.com/d-zero-dev/nitpicker/commit/f3c5c91795275490c3c8aabfb36930e0d69c05be))
- **crawler:** make `getCrawlingState` pending strictly in-scope and anchor-referenced ([8f1dc4a](https://github.com/d-zero-dev/nitpicker/commit/8f1dc4ab223108b148993acc30c5b7fbc0e2d971))
- **crawler:** pre-insert --inventory HTML seeds to survive scrape-phase interruption ([#121](https://github.com/d-zero-dev/nitpicker/issues/121)) ([be4e25b](https://github.com/d-zero-dev/nitpicker/commit/be4e25bd9e0de3536daec227973ca0116f3ea8d8))
- **crawler:** preserve 4xx/5xx status when GET fallback returns the same code ([7c358f7](https://github.com/d-zero-dev/nitpicker/commit/7c358f76e3704da53b1aee84f4759dab7d862f99))
- **crawler:** propagate inventory lineage through redirect chain intermediates ([c0f0ea4](https://github.com/d-zero-dev/nitpicker/commit/c0f0ea40b7ee39306068157b7e93734f6a4d0fff))
- **crawler:** put isExternal first in idx_pages_listfilter — fix the COUNT-only 8.7s regression ([e2837fc](https://github.com/d-zero-dev/nitpicker/commit/e2837fcd6b04d62f5f3dde0dbd24f9038cdc5b87)), closes [#96](https://github.com/d-zero-dev/nitpicker/issues/96) [#96](https://github.com/d-zero-dev/nitpicker/issues/96) [#96](https://github.com/d-zero-dev/nitpicker/issues/96)
- **crawler:** recover "certificate has expired" + puppeteer "detached frame" from unknown ([82379ed](https://github.com/d-zero-dev/nitpicker/commit/82379edb6d3a8265c8e4c259cc0a69b82de77ab9))
- **crawler:** register page.authenticate by default to drain native HTTP-auth dialogs ([3310dba](https://github.com/d-zero-dev/nitpicker/commit/3310dba92f4e887c6e2a9689fd5252291a2788df))
- **crawler:** seed inventory pagesScrapedOffset from existing scraped count ([4f2a872](https://github.com/d-zero-dev/nitpicker/commit/4f2a8729562ae24591fe1266502214cc0005d660))
- **crawler:** skip per-URL interval delay for DNS-burned hosts ([f1a7ac0](https://github.com/d-zero-dev/nitpicker/commit/f1a7ac092f84785910a04a885aaae4f91f5069e3))
- **crawler:** strip URL-embedded credentials before scrapeStart to stop cross-origin leak ([abfc15e](https://github.com/d-zero-dev/nitpicker/commit/abfc15e09d0cf216ce5eaf8cd653fabae7201c75))
- **crawler:** suppress DNS burn cascade for hosts proven alive in this session ([8a9d46c](https://github.com/d-zero-dev/nitpicker/commit/8a9d46cd1cd1bb05c89909c2310e9bcf7079ad34)), closes [#91](https://github.com/d-zero-dev/nitpicker/issues/91)
- **crawler:** tighten error-recovery edges flagged by code-review xhigh ([2ef4748](https://github.com/d-zero-dev/nitpicker/commit/2ef47484960430de063084dd34e6b65086c0c42d))
- **github:** key build cache by github.sha to avoid hashFiles drift ([b3ca194](https://github.com/d-zero-dev/nitpicker/commit/b3ca19417b8a6b63f7c02182746fc12d81f0dc75))
- **github:** use grep instead of awk in verify-shards to survive yaml reformatting ([7d2037b](https://github.com/d-zero-dev/nitpicker/commit/7d2037bd90ccbde03c9e766849e73cc6f54176fc))
- **query:** exclude excludes-pattern pages from summary distributions ([0284b5e](https://github.com/d-zero-dev/nitpicker/commit/0284b5ec76290c6460976943b60e9da0756fd7dc))
- **repo:** add-perf-indexes — survive WAL/SHM teardown race when re-tarring ([9256b5a](https://github.com/d-zero-dev/nitpicker/commit/9256b5a61d0b2880994dcf920255619698dcffbc))
- **viewer:** default-cap /api/graph + persist result so large archives stop returning Invalid string length ([6196051](https://github.com/d-zero-dev/nitpicker/commit/619605105f72c6f01c01830a0008ce58e6529813))
- **viewer:** promote pageSize to a first-class URL query (parity with page) ([a1b3f9e](https://github.com/d-zero-dev/nitpicker/commit/a1b3f9ef9fd12f779634cb59f27f4129af2b175e))
- **viewer:** show refetch feedback so Pager clicks feel immediate ([2c71a4a](https://github.com/d-zero-dev/nitpicker/commit/2c71a4a5ab6f787fed2c6a5a0573610aa9a75774))

- feat(viewer)!: switch list views to MPA pagination by default, virtual scroll opt-in ([7fd00db](https://github.com/d-zero-dev/nitpicker/commit/7fd00db3e4f0ee16ebbb9e68b931bc45c19dee46))

### Features

- **cli:** isolated-clusters / get-isolated-cluster subcommands + --include-redirect-sources ([4867d35](https://github.com/d-zero-dev/nitpicker/commit/4867d35b08a55aaf3c5e3c72be10e030f63e40a5))
- **crawler,query,cli:** inventory_runs audit log (Phase 1) ([4fccf41](https://github.com/d-zero-dev/nitpicker/commit/4fccf410c7a60625ad55f39f2d71e5d92b8bffcf))
- **crawler:** add client-blocked kind + tighten tls / timeout regex ([05516c5](https://github.com/d-zero-dev/nitpicker/commit/05516c5126317f5889a322ad67fb707621c8c94b))
- **crawler:** add idx_pages_summary_contenttype + idx_pages_summary_failed for getSummary ([790e9e4](https://github.com/d-zero-dev/nitpicker/commit/790e9e49e821aa0937217c2c34b4a32c09fbdf86)), closes [#96](https://github.com/d-zero-dev/nitpicker/issues/96) [#96](https://github.com/d-zero-dev/nitpicker/issues/96)
- **crawler:** add tar cache for read-only archive opens ([8632a44](https://github.com/d-zero-dev/nitpicker/commit/8632a44be9c840bf3f1aa858fee60135d653f644))
- **crawler:** cache DNS-burned hosts and short-circuit retries ([7d2681e](https://github.com/d-zero-dev/nitpicker/commit/7d2681e1ccfb605add5da4acb97bdd0a41db8abf))
- **crawler:** classify EAI_AGAIN / EREFUSED / local-network / parse-error ([65b1ea5](https://github.com/d-zero-dev/nitpicker/commit/65b1ea59a9553f0ea670806d4f7bcdc6e6955ccc))
- **crawler:** escalate HEAD pre-flight timeout per retry attempt ([ccaa263](https://github.com/d-zero-dev/nitpicker/commit/ccaa263a131618211540caeccafb13a5312671ed))
- **crawler:** exclude permanent failure kinds from --retry-failed reset ([8ab1f21](https://github.com/d-zero-dev/nitpicker/commit/8ab1f21a0f48dad9864428cf97e49f708bbe648b))
- **crawler:** fall back to GET when HEAD response is unusable ([cc8f3e4](https://github.com/d-zero-dev/nitpicker/commit/cc8f3e4e4851b7b5ce70a77796f680ba80860a55))
- **crawler:** puppeteer one-shot fallback when HEAD/GET both die on HTML URL ([ca38053](https://github.com/d-zero-dev/nitpicker/commit/ca38053a099dc8088140fd22ca8997954890911a))
- **crawler:** rescue JS-redirect navigations as redirect edges ([a39a486](https://github.com/d-zero-dev/nitpicker/commit/a39a486722de57dd35d36d7b61c2b484304ae315))
- **mcp-server:** list_isolated_clusters / get_isolated_cluster + redirect-resolved list_links ([b89a577](https://github.com/d-zero-dev/nitpicker/commit/b89a5779837f19125f36fda683e502f6655c623b))
- **query,viewer:** subdivide status=-1 by errorKind in Summary ([cd9a85b](https://github.com/d-zero-dev/nitpicker/commit/cd9a85bc4ac0c168f6c5760e18d92f4a64b022a7))
- **query:** accept precomputed components / referrer-count map on isolated-\* and page-links ([bf610fd](https://github.com/d-zero-dev/nitpicker/commit/bf610fd61be379816403996e74e14774841440f3))
- **query:** isolated-clusters + source-based isolated-pages + redirect-resolved listLinks ([48d3e77](https://github.com/d-zero-dev/nitpicker/commit/48d3e77e6796583e307f79968eb062ccb30db190))
- **query:** route ArchiveManager open through Archive.openCached ([f607cfd](https://github.com/d-zero-dev/nitpicker/commit/f607cfd5fb4b1989279b3af98384493124ab864c))
- **viewer:** isolated-clusters view + infinite-scroll isolated-pages + retire orphaned chip ([711e434](https://github.com/d-zero-dev/nitpicker/commit/711e43441707c3267b309366c38a4a9295dff6ca))
- **viewer:** per-archive precompute caches drop isolated-\* / page-links to single-digit-ms ([096bd29](https://github.com/d-zero-dev/nitpicker/commit/096bd29dcb4cdc50435859ee10a71ea0205d08b7))
- **viewer:** per-archive process cache for getSummary — warm hits return in ms ([fc453d7](https://github.com/d-zero-dev/nitpicker/commit/fc453d792979e068f811473b89162dbd9a69d5f3))
- **viewer:** persist precomputed caches to disk across restarts ([101e6ae](https://github.com/d-zero-dev/nitpicker/commit/101e6aeb59f7ffc2e5f1d6c327b2806f6d360019)), closes [#98](https://github.com/d-zero-dev/nitpicker/issues/98)
- **viewer:** translate client-blocked error kind label ([8262caf](https://github.com/d-zero-dev/nitpicker/commit/8262caf54883b8b17d2544a035b0af7a6465cdf8))
- **viewer:** translate new ErrorKind buckets for the Errors view ([c2a9e03](https://github.com/d-zero-dev/nitpicker/commit/c2a9e031ea402838ff625910e229ed6ef961ec26))

### Performance Improvements

- **crawler:** 368x faster listPages on large archives via composite covering index ([7747f49](https://github.com/d-zero-dev/nitpicker/commit/7747f4907e4e9a25332ca016588e566d7bda7065))
- **crawler:** add covering indexes for listUnusedResources and listImages ([e1b6b95](https://github.com/d-zero-dev/nitpicker/commit/e1b6b95788f7878174cc97ab0a13dce9a204b807)), closes [#96](https://github.com/d-zero-dev/nitpicker/issues/96)
- **github:** shard e2e suite across 4 matrix jobs to cut wall-clock ([ae8bbe5](https://github.com/d-zero-dev/nitpicker/commit/ae8bbe5002e29f7d8fb492990a50473842be6d01))
- **query:** SQL-first sweep — N+1 → GROUP_CONCAT, parallelise graph fetch, document accepted costs ([508f4b8](https://github.com/d-zero-dev/nitpicker/commit/508f4b8c28f6a2e82bfc1b5051bc7e2176da669b))

### BREAKING CHANGES

- the viewer's default list-mode is now MPA pagination
  instead of infinite scroll. Operators can revert per-tab via the TopBar
  mode toggle; the preference persists in localStorage
  (`nitpicker-pagination-mode`, `nitpicker-page-size`). 0.x semver — no
  migration guide required.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

# [0.11.0](https://github.com/d-zero-dev/nitpicker/compare/v0.9.0...v0.11.0) (2026-06-18)

### Bug Fixes

- **analyze-main-contents:** report zero counts when no main content is found ([9c946c4](https://github.com/d-zero-dev/nitpicker/commit/9c946c4b3fbc1d9fb82ed185b56e1b1a39b1ad0f))
- **crawler:** clear a page's anchors and images before re-insert on re-scrape ([42b3c9a](https://github.com/d-zero-dev/nitpicker/commit/42b3c9a1bd3617e0ad58ae8f27c940965008da83)), closes [#70](https://github.com/d-zero-dev/nitpicker/issues/70)
- **crawler:** force-kill chromium when browser.close() hangs after session loss ([bef710c](https://github.com/d-zero-dev/nitpicker/commit/bef710c071fdaf940f6ed319f9ea1c57c9306d25))
- **crawler:** merge zipped snapshots on write so appended pages keep their HTML ([3e29c17](https://github.com/d-zero-dev/nitpicker/commit/3e29c17d02e1066862ec334fb1cdb412f9864791))
- **crawler:** normalize resources content-type too ([d7d5dc3](https://github.com/d-zero-dev/nitpicker/commit/d7d5dc36b7d52664addb6b626910e7e530e95df3)), closes [#72](https://github.com/d-zero-dev/nitpicker/issues/72)
- **crawler:** normalize stored content-type so page-ness predicates agree ([31d034d](https://github.com/d-zero-dev/nitpicker/commit/31d034d84147304b3d367ada3bf29c1768442b05)), closes [#72](https://github.com/d-zero-dev/nitpicker/issues/72)
- **crawler:** preserve anchors on empty re-scrape and clear redirect-source rows ([4a1176b](https://github.com/d-zero-dev/nitpicker/commit/4a1176bb7e93b2b204194fc22c99edb91dfab885)), closes [#70](https://github.com/d-zero-dev/nitpicker/issues/70)
- **crawler:** reject the crawl when persisting a crawl error fails ([b4ee344](https://github.com/d-zero-dev/nitpicker/commit/b4ee3440bd2d8a8a51caaf85688306fe825cc2f5))
- **crawler:** resolve referrers through redirects and expose through/throughId ([0aa00ec](https://github.com/d-zero-dev/nitpicker/commit/0aa00ec84778cff48cc8977a42995c71ccc53f20))
- **crawler:** stop treating non-HTML resources as HTML pages ([a2aa506](https://github.com/d-zero-dev/nitpicker/commit/a2aa5069d924d887dfc48cb2021a88a28cf3504f)), closes [#72](https://github.com/d-zero-dev/nitpicker/issues/72)
- **crawler:** unify HTML detection and widen the responseHeaders type ([0d74049](https://github.com/d-zero-dev/nitpicker/commit/0d7404987e67af58e8e2f4808e16bf3deadd89e1))
- **crawler:** widen Spawner stdio to SpawnOptions so CI build passes ([0d0d337](https://github.com/d-zero-dev/nitpicker/commit/0d0d337381706cdb695eafbac7d6874a17d37975))
- **query:** exclude non-HTML resources (not errored pages) from page list and summary ([354e0b7](https://github.com/d-zero-dev/nitpicker/commit/354e0b7fd861f7e44e80cf0f1da15a70b68ac15d)), closes [#72](https://github.com/d-zero-dev/nitpicker/issues/72)
- **query:** resolve inbound links and referrer counts through redirects ([f39b4b4](https://github.com/d-zero-dev/nitpicker/commit/f39b4b4c5ca66bc64640a34cbeb503a82b3d4ac0)), closes [#71](https://github.com/d-zero-dev/nitpicker/issues/71)

- feat(crawler)!: gate archive opens by info.version and survive .nitpicker renames ([7989e09](https://github.com/d-zero-dev/nitpicker/commit/7989e09f7174b153549fe109dd1d546bcdaee16e))
- feat(crawler)!: store HTML snapshots as zstd BLOBs inside SQLite ([1da73c3](https://github.com/d-zero-dev/nitpicker/commit/1da73c36024cad4d68f4efd744b04e3192e361f1)), closes [#23](https://github.com/d-zero-dev/nitpicker/issues/23) [pre-#75](https://github.com/pre-/issues/75)

### Features

- **cli,mcp:** expose isolated-pages / unused-resources via query CLI and MCP tools ([e0c0c5c](https://github.com/d-zero-dev/nitpicker/commit/e0c0c5c6180afb4b5f7f720c8df4553408c42f30))
- **cli:** accept a stub directory as `viewer` positional arg ([cbab270](https://github.com/d-zero-dev/nitpicker/commit/cbab270a735a253a9d2a317838ceb9e4d9e50872))
- **cli:** add --contentTypeCategory flag to pages sub-command ([27f10cb](https://github.com/d-zero-dev/nitpicker/commit/27f10cb2c99ef6f0cd571c7d7da7f8548ec2deae))
- **cli:** add --retry-failed flag to the crawl command ([89485d4](https://github.com/d-zero-dev/nitpicker/commit/89485d424aa3a83caa0d9be3eb21f67b60052bed))
- **cli:** add the error-kinds query sub-command ([7657d57](https://github.com/d-zero-dev/nitpicker/commit/7657d571a9cbf84b5e7c3fc4c792444515d68cae))
- **cli:** add viewer subcommand ([c386949](https://github.com/d-zero-dev/nitpicker/commit/c3869499804be1817543170db0fee5a2015353f5))
- **cli:** wire up crawl --inventory flag and dispatch ([61b9054](https://github.com/d-zero-dev/nitpicker/commit/61b905484dbf3e016c472dc6b246e28b6da5d0c1))
- **crawler:** add CrawlerOrchestrator.inventory() + existing-url helpers ([869e99e](https://github.com/d-zero-dev/nitpicker/commit/869e99e9140e96276ccf7ddbb56739497d7ff75f))
- **crawler:** add read-only mode and live-crawl-aware helpers ([e67ac75](https://github.com/d-zero-dev/nitpicker/commit/e67ac75fded57ab614d39a2a200279f2c23bb0c7))
- **crawler:** add retryFailed to re-fetch failed pages from an archive ([7e20a29](https://github.com/d-zero-dev/nitpicker/commit/7e20a2933f7e8d63d38afef7012a0a9f15f54a9f))
- **crawler:** add source provenance column to pages and resources ([1a78fe1](https://github.com/d-zero-dev/nitpicker/commit/1a78fe12eb786c8f7292bcd8bf5e423aee046178))
- **crawler:** force-kill the entire Chromium process tree on close timeout ([e91c0f2](https://github.com/d-zero-dev/nitpicker/commit/e91c0f256fc49520d02a47f8c55b09a21c4e42a0))
- **crawler:** label crawl progress counts as URLs and add thousands separators ([1ab7418](https://github.com/d-zero-dev/nitpicker/commit/1ab7418a43d044d7c383165ee6432c30ddca7a5e))
- **crawler:** prioritise likely-HTML URLs in the crawl queue ([df73a9f](https://github.com/d-zero-dev/nitpicker/commit/df73a9fcbd2444185f07a02e30877f804d00c869))
- **crawler:** record crawler-level errors to a structured crawl_errors table ([2ebdc08](https://github.com/d-zero-dev/nitpicker/commit/2ebdc089fb1ece9d430e462f6a3834f127dde030))
- **crawler:** record partial scrape failures in the page_errors archive table ([ee3c832](https://github.com/d-zero-dev/nitpicker/commit/ee3c832f0420ccf1e0b03b2e87cd10c5b4aa3c3c))
- **crawler:** reuse captured sub-resource data to skip redundant HEAD pre-flights ([c99144c](https://github.com/d-zero-dev/nitpicker/commit/c99144c446dec8d39ec980acabb179c6cd20240b))
- **crawler:** show rendered HTML page count in crawl progress header ([06cc9d7](https://github.com/d-zero-dev/nitpicker/commit/06cc9d793bef045b4ed5b5c3c05aa8fb3bc7b473))
- **crawler:** skip re-rendering redirect destinations already crawled ([a0bb037](https://github.com/d-zero-dev/nitpicker/commit/a0bb037e3a614a00962ec29bb86b2b3089931a02)), closes [#73](https://github.com/d-zero-dev/nitpicker/issues/73)
- **crawler:** stream snapshot HTML from the zip central directory ([cc87054](https://github.com/d-zero-dev/nitpicker/commit/cc87054f60bd2def104078ae5f1bd8f5e545b8ef))
- **crawler:** thread inventoryMode source label through Crawler → Archive → Database ([109d346](https://github.com/d-zero-dev/nitpicker/commit/109d346503af5ada413bb3fd5a3f5e4a3bacaf36))
- **mcp-server:** advertise contentTypeCategory on list_pages ([c616c89](https://github.com/d-zero-dev/nitpicker/commit/c616c8946b43a5cabacc8c892f469dc44b7a9408))
- **mcp-server:** surface mode and crawlerPid via open_archive ([9f54def](https://github.com/d-zero-dev/nitpicker/commit/9f54defc41e07666109e5c766586312e47f1f9f4))
- **query:** accept stub directories in ArchiveManager.open ([d51b605](https://github.com/d-zero-dev/nitpicker/commit/d51b60517e9aa83108fd3142e800521b4aa8ca5d))
- **query:** add content-type classification engine ([529df8c](https://github.com/d-zero-dev/nitpicker/commit/529df8c4daddb1ceb7f8a685662da26999b22af9))
- **query:** add link-graph and per-page-links queries ([4b8fb69](https://github.com/d-zero-dev/nitpicker/commit/4b8fb69fbf7d891c4c6551fabfd387a949376313))
- **query:** add listIsolatedPages / listUnusedResources ([5a467d3](https://github.com/d-zero-dev/nitpicker/commit/5a467d304bd0f9764d88c7c08b287434c3d0f25c))
- **query:** classify crawl failures by cause with getErrorKinds + error-kinds query ([a7601ad](https://github.com/d-zero-dev/nitpicker/commit/a7601adec4213dcb84deef9773d519ed1114ce3e))
- **query:** expand ContentTypeCategory and add content-row totals to summary ([bac1aed](https://github.com/d-zero-dev/nitpicker/commit/bac1aedefd830ad24f620e3d38fba38add218917))
- **repo:** replace migrate-html-to-blob with migrate-to-0.10 (Step A+B+C) ([d602245](https://github.com/d-zero-dev/nitpicker/commit/d602245bd75f67b4d59d8405bbac471b078a951f)), closes [#75](https://github.com/d-zero-dev/nitpicker/issues/75)
- **viewer:** accept stub directories and distinguish live vs interrupted crawls ([6e64fe5](https://github.com/d-zero-dev/nitpicker/commit/6e64fe5afd55b25c5118acc449e925d07cda9e99))
- **viewer:** add an Errors view for crawl-failure causes ([7e181d6](https://github.com/d-zero-dev/nitpicker/commit/7e181d670ec1b90ccfc987852a0cf160fbc75bec))
- **viewer:** add content-type filter and distribution chart ([f719bb2](https://github.com/d-zero-dev/nitpicker/commit/f719bb261560757ff8abc05397726af041ed775f))
- **viewer:** add footer badge styles for stub-mode crawl state ([da79f10](https://github.com/d-zero-dev/nitpicker/commit/da79f10ddde62022de7767ac572412007d48d021))
- **viewer:** add local browser viewer for .nitpicker archives ([dbc5427](https://github.com/d-zero-dev/nitpicker/commit/dbc5427acbdf7b1646a7040678fa014a389ef836))
- **viewer:** expose isolated-pages and unused-resources surfaces ([f4939ed](https://github.com/d-zero-dev/nitpicker/commit/f4939edc295887383463c3a5b4ede303e0ca173e))
- **viewer:** redesign summary cards, legend layout, and content-type swatches ([710734f](https://github.com/d-zero-dev/nitpicker/commit/710734f9560fa6a5b09f85601d3e85ba6a8dc042))
- **viewer:** rework summary bars and add macOS-style content-type stacked bar ([fa35ea5](https://github.com/d-zero-dev/nitpicker/commit/fa35ea5e545ad8b8db23dfb53b21d6b473846ca7))

### Performance Improvements

- **repo:** parallelize Step C and skip non-HTML BLOBs in migrate-to-0.10 ([26410b8](https://github.com/d-zero-dev/nitpicker/commit/26410b80978ce61451b0f265a1c9baee9e4fe9c0))

### BREAKING CHANGES

- IncompatibleArchiveError(archiveVersion, currentMajor: number)
  became IncompatibleArchiveError(archiveVersion, requiredVersion: string).
  Callers outside this monorepo will need to update construction sites; the
  public crawler API re-export now surfaces the new signature.
- `.nitpicker` archives no longer contain `snapshot-html.zip`. HTML bodies live in two
  new SQLite tables (`page_html_blobs` keyed by SHA-256, `page_html_ref` mapping page id → hash) inside
  the same `db.sqlite` file. The tar payload is effectively a single SQLite file.

`Database.updatePage` now returns just `pageId` and takes `writeHtml: boolean` in place of the legacy
`snapshotDir` argument. `ArchiveAccessor.getHtmlOfPage` now takes a `pageId: number` instead of a
relative file path. `Database.clearHtmlPath` / `getHtmlPathOnPage`, `Archive.SNAPSHOT_HTML_DIR`, and
`DatabaseOption.workingDir` are gone.

Why:

- Eliminates the per-`--append` zip re-compression cost (multi-tens-of-minutes for 100k+ pages),
  unlocking million-page-scale crawls.
- Hash-keyed storage dedups identical bodies within a crawl (404 templates, error pages, …) and

# [0.9.0](https://github.com/d-zero-dev/nitpicker/compare/v0.8.0...v0.9.0) (2026-05-29)

### Features

- **cli:** expose --dedupe-resources flag for report and pipeline ([7749414](https://github.com/d-zero-dev/nitpicker/commit/77494146e42ff188eaffc0716cfbd6ff5240b19a))
- **report-google-sheets:** add canonical-URL dedupe mode for the Resources sheet ([877f887](https://github.com/d-zero-dev/nitpicker/commit/877f887234ddf3eb8abe191ceb3be08e7d61be89))
- **report-google-sheets:** add Query Pattern column with precise overflow detection ([ea4b6fa](https://github.com/d-zero-dev/nitpicker/commit/ea4b6fa84cbea5f9855531e803f9b162f17d0caa))
- **report-google-sheets:** sort Resources by natural URL order before output ([62c4787](https://github.com/d-zero-dev/nitpicker/commit/62c4787d8c807addbbc3fa055f52b2a2fdca53c2))
- **report-google-sheets:** stream Phase 2/3 row sends so large reports do not OOM ([5e90c13](https://github.com/d-zero-dev/nitpicker/commit/5e90c13138f0e02d7fedf20369a7f82424ef05b6))
- **report-google-sheets:** subscribe to Sheet.onProgress in Phase 3 finalize ([c1a09cf](https://github.com/d-zero-dev/nitpicker/commit/c1a09cfdfa6769d40b94955887105ac9a41122d5))

### Performance Improvements

- **report-google-sheets:** port Martin Pool's strnatcmp for the Resources sort ([2079e6e](https://github.com/d-zero-dev/nitpicker/commit/2079e6ec46d4941e43096370015d2ddab02b5060))
- **report-google-sheets:** sort dedupe output after aggregation, not before ([3e8802e](https://github.com/d-zero-dev/nitpicker/commit/3e8802edcc4d586f186aecf978c7167dd6e10dfe))

# [0.8.0](https://github.com/d-zero-dev/nitpicker/compare/v0.7.0...v0.8.0) (2026-05-16)

### Bug Fixes

- **crawler:** dedupe initial URLs so append-mode does not race on a URL in both resume pending and the new roots ([06aeda7](https://github.com/d-zero-dev/nitpicker/commit/06aeda7924dd57fcbeeed8e61fb41900acc14a46))
- **crawler:** make scope match port-aware ([691e876](https://github.com/d-zero-dev/nitpicker/commit/691e87621e20ebf1194d14a231e53a4551675641))
- **crawler:** release archive lock on every CrawlerOrchestrator.append error path ([d8878d6](https://github.com/d-zero-dev/nitpicker/commit/d8878d68a26506601d17ad236516fd39d639f74d))
- **crawler:** stop swallowing append restore failures and tighten updateConfig safety ([b9405f1](https://github.com/d-zero-dev/nitpicker/commit/b9405f1a5fa9e340923424d09d319d199fec6b3a))

- feat(cli)!: flip --append to take URLs and use the positional as the archive ([01ee205](https://github.com/d-zero-dev/nitpicker/commit/01ee205406a4443b6a42b7a0714504f8ccffa8be))
- feat(crawler)!: merge positional roots into info.scope and crawler scope map ([1166b50](https://github.com/d-zero-dev/nitpicker/commit/1166b50a2cd293a8c6a3d42d45a435fc6d379dda))
- refactor(crawler)!: unify Crawler.start and startMultiple into a single multi-root API ([cb700df](https://github.com/d-zero-dev/nitpicker/commit/cb700df977376b81a100cb9ce5dfefeda7846a2b))
- feat(crawler)!: add info.roots column, advisory archive lock, and repromote/updateConfig DB ops ([4545614](https://github.com/d-zero-dev/nitpicker/commit/4545614386f2e5cf1f54ee15e711435c98468d9c))
- refactor(crawler)!: consolidate scope-entry lookup into findScopeEntry ([b2c9766](https://github.com/d-zero-dev/nitpicker/commit/b2c9766cb43078624f93ae0ded2ba7deb432b313))

### Features

- **cli:** accept multiple positional URLs and tighten flag exclusions ([33fd443](https://github.com/d-zero-dev/nitpicker/commit/33fd44364cfaa264b8a7eec17ddfcd56d4c0c81d))
- **cli:** add --append flag for incremental crawl on an existing archive ([9c0e02e](https://github.com/d-zero-dev/nitpicker/commit/9c0e02e605caa82fea9a3af8b39f8515e9e84fbd))
- **crawler:** add CrawlerOrchestrator.append for incremental scope expansion ([2a7fdbb](https://github.com/d-zero-dev/nitpicker/commit/2a7fdbbb2d70209d301ab62a1201ac2007243e94))
- **mcp-server:** include roots in open_archive response ([a58c942](https://github.com/d-zero-dev/nitpicker/commit/a58c942004565a584a690c87d265db85670c27b5))
- **query:** expose roots on SummaryResult and OpenArchiveResult ([0563072](https://github.com/d-zero-dev/nitpicker/commit/05630720d67aa352462eace2a9692428edb5275a))

### BREAKING CHANGES

- the CLI invocation order for append is reversed. Old
  `crawl --append archive.nitpicker https://x/` becomes
  `crawl archive.nitpicker --append https://x/`. The internal
  `CrawlerOrchestrator.append(archivePath, newUrls, ...)` JS API is unchanged.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

- `info.scope` now contains the positional root URLs in
  addition to whatever was passed via `options.scope`. Callers that round-trip
  `info.scope` and expect it to be the literal `--scope` value will see the
  roots prepended.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

- `Crawler.start` signature changes from `(url)` to
  `(urls[], opts?)`. `Crawler.startMultiple` is removed; pass
  `{ recursive: false }` to the unified `start` for list-mode behaviour.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

- `Config` now requires `roots: string[]`. `Database.connect` /
  `Archive.create` / `Archive.open` / `Archive.resume` run migrations on every
  call, so a `.nitpicker` opened by this version writes back the new column.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

- `isExternalUrl` adds an optional `options` parameter for
  ParseURLOptions, and `injectScopeAuth` now takes `(url, matchedScope)` instead
  of `(url, scopeMap)`. `findBestMatchingScope` and `isInAnyLowerLayer` are
  removed; call sites should use `findScopeEntry` instead.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

# [0.7.0](https://github.com/d-zero-dev/nitpicker/compare/v0.6.5-alpha.0...v0.7.0) (2026-05-13)

### Bug Fixes

- **cli:** ensure archive close and explicit exit after work completes ([6b736b2](https://github.com/d-zero-dev/nitpicker/commit/6b736b2edf7117956aac094c00ce364a19f5fc38))
- **crawler:** cancel HEAD request timeout to prevent timer leak ([10f1b7a](https://github.com/d-zero-dev/nitpicker/commit/10f1b7a370943f953aaf7b9c7dec8153864134de))
- **github:** add dist-tag detection to publish workflow ([a4cf524](https://github.com/d-zero-dev/nitpicker/commit/a4cf5249a4382b6242bffd18dc9e8b4f2404fc43))

### Features

- **analyze-lighthouse:** cap pool concurrency to 2 to throttle chrome launches ([86943e2](https://github.com/d-zero-dev/nitpicker/commit/86943e2a29aecd28e2e47dfe8ce1dcad26acdfd8))
- **cli:** add -v / --version flag for version output ([ad9eef4](https://github.com/d-zero-dev/nitpicker/commit/ad9eef44e95083332e8ae5da5d411ad40f70631b))
- **repo:** add 7-day cooldown period for npm package releases ([cf49097](https://github.com/d-zero-dev/nitpicker/commit/cf49097d1d7453b7f2b80c4a6c1eb515075f05c0))

## [0.6.5-alpha.0](https://github.com/d-zero-dev/nitpicker/compare/v0.6.4...v0.6.5-alpha.0) (2026-04-08)

**Note:** Version bump only for package nitpicker-monorepo

## [0.6.4](https://github.com/d-zero-dev/nitpicker/compare/v0.6.3...v0.6.4) (2026-04-01)

### Bug Fixes

- **report-google-sheets:** add ServerError label to onLog countdown display ([752cec8](https://github.com/d-zero-dev/nitpicker/commit/752cec880f5af78f73111ddb52d4b583821cb4f9))
- **report-google-sheets:** fix 3 bugs in data sheet generators and add unit tests ([bf2c08d](https://github.com/d-zero-dev/nitpicker/commit/bf2c08d746eba85bcb746fc11ec25703d5222118)), closes [#14](https://github.com/d-zero-dev/nitpicker/issues/14)

## [0.6.3](https://github.com/d-zero-dev/nitpicker/compare/v0.6.2...v0.6.3) (2026-03-30)

### Bug Fixes

- **cli,crawler,query:** address QA review findings ([0c53d1e](https://github.com/d-zero-dev/nitpicker/commit/0c53d1e8a2b32a0cb1101975232ca3d356f2ad61))
- **crawler:** resolve unhandled abort errors in redirect-table tests ([8e4a31f](https://github.com/d-zero-dev/nitpicker/commit/8e4a31f488103205b95a103bb08750a1c50487a3))

## [0.6.2](https://github.com/d-zero-dev/nitpicker/compare/v0.6.1...v0.6.2) (2026-03-30)

### Bug Fixes

- **crawler:** update @d-zero/beholder to 2.1.1 ([02585f5](https://github.com/d-zero-dev/nitpicker/commit/02585f55fa128fd790f552d25b5a403cbec11df9))
- **crawler:** update @d-zero/beholder to 2.1.2 ([98177f5](https://github.com/d-zero-dev/nitpicker/commit/98177f5f1f8c048b7098b81456d0eda8f7b2eda4))

## [0.6.1](https://github.com/d-zero-dev/nitpicker/compare/v0.6.0...v0.6.1) (2026-03-27)

### Bug Fixes

- **crawler:** add label to openPage phase countdown log ([0e0ffc6](https://github.com/d-zero-dev/nitpicker/commit/0e0ffc6a7f8438b1af715e01223267d47f630495))
- **crawler:** ignore duplicate resource-referrer inserts ([63629f7](https://github.com/d-zero-dev/nitpicker/commit/63629f79c496f54cb03eadb33b3a55de1d6347ec))
- **crawler:** propagate Basic Auth credentials from root scope to subpages ([eb9adf3](https://github.com/d-zero-dev/nitpicker/commit/eb9adf394594c95ae2eced5989cce2b91163868f))
- **crawler:** skip self-redirects to prevent pages from being excluded in reports ([fb7b3b9](https://github.com/d-zero-dev/nitpicker/commit/fb7b3b9aef82291764e7315dd7974cdf6140b2d5))
- **crawler:** split comma-separated --exclude patterns correctly ([99903a2](https://github.com/d-zero-dev/nitpicker/commit/99903a2150121fc0a9a230738de4d6ce79945341))
- **crawler:** use lane-unique countdown IDs in HEAD request retry log ([b839a32](https://github.com/d-zero-dev/nitpicker/commit/b839a3281e5106a026aac267167dc4d79ad41ef7))

# [0.6.0](https://github.com/d-zero-dev/nitpicker/compare/v0.5.1...v0.6.0) (2026-03-16)

### Bug Fixes

- add exhaustive switch checks and improve test coverage for query CLI ([0243bef](https://github.com/d-zero-dev/nitpicker/commit/0243befef5f5b19b2caca767974649e0f530256c))
- address QA review findings for query CLI command ([656e51c](https://github.com/d-zero-dev/nitpicker/commit/656e51c2338c6a7a0f3349fe298f72ab190af6ad))

### Features

- add query CLI command for querying .nitpicker archives ([f063e0a](https://github.com/d-zero-dev/nitpicker/commit/f063e0a474755b122c025f592e8c91715089ffd8))

## [0.5.1](https://github.com/d-zero-dev/nitpicker/compare/v0.5.0...v0.5.1) (2026-03-13)

### Bug Fixes

- add try/finally for exception-safe cleanup and add missing tests ([b6c4ae0](https://github.com/d-zero-dev/nitpicker/commit/b6c4ae0bfdef511f5d64bd4593504cf6209a13f0))
- remove process signal listeners to prevent MaxListenersExceededWarning ([2d7359c](https://github.com/d-zero-dev/nitpicker/commit/2d7359c4c6e72517dd4ad07da3633c59b21c15d1))

# [0.5.0](https://github.com/d-zero-dev/nitpicker/compare/v0.4.4...v0.5.0) (2026-03-13)

### Bug Fixes

- --single と --list 同時指定時の警告追加とコードコメント改善 ([f16172b](https://github.com/d-zero-dev/nitpicker/commit/f16172b03d471b63d3bbf74efd9f5e3c19625112))
- --single フラグで再帰クロールを停止するよう修正 ([c59c392](https://github.com/d-zero-dev/nitpicker/commit/c59c392c5e18bec3fe51fdc1a292054958de4623)), closes [#32](https://github.com/d-zero-dev/nitpicker/issues/32)
- add path traversal protection and improve error sanitization ([b376e86](https://github.com/d-zero-dev/nitpicker/commit/b376e867e9e759f2999552e0e24d5e3e7ce912e4))
- address QA review findings across query and mcp-server packages ([1ae9b7d](https://github.com/d-zero-dev/nitpicker/commit/1ae9b7d2a4bcc4ee83ddae39fc2214070c4d5792))
- address QA review findings for archive-manager ([d0c2171](https://github.com/d-zero-dev/nitpicker/commit/d0c21717167239eb16618d6f8ad1b4fa94de7e2f))
- address security audit findings ([99a2202](https://github.com/d-zero-dev/nitpicker/commit/99a2202f2330e606adc5f8c222e63ef98106c02a))
- **analyze-axe:** make toError parameter optional and add object test ([6afee12](https://github.com/d-zero-dev/nitpicker/commit/6afee1236712db15d03f04b0447e849bd5775654))
- **analyze-axe:** preserve stack trace when coercing caught errors ([434257d](https://github.com/d-zero-dev/nitpicker/commit/434257d9e9d3b8c264eb28f7c9b99fa9b90dcb5a)), closes [#9](https://github.com/d-zero-dev/nitpicker/issues/9)
- **analyze-lighthouse:** Chrome プロセスがエラー時にリークする問題を修正 ([6ac3271](https://github.com/d-zero-dev/nitpicker/commit/6ac3271a9f645ba99551fb8b039724ac909f910f)), closes [#8](https://github.com/d-zero-dev/nitpicker/issues/8)
- **cli,crawler:** map CLI flag names to CrawlConfig properties ([3003025](https://github.com/d-zero-dev/nitpicker/commit/30030251d0c79516795d77ddc65f1eb2c2d657ca)), closes [#1](https://github.com/d-zero-dev/nitpicker/issues/1)
- **cli:** add analyze plugins to CLI dependencies for npx compatibility ([efdfcff](https://github.com/d-zero-dev/nitpicker/commit/efdfcff36ccfac746ac0de3a223aa2c1f66c7aba)), closes [#34](https://github.com/d-zero-dev/nitpicker/issues/34)
- **cli:** address --output flag QA/PdM review findings ([a36270c](https://github.com/d-zero-dev/nitpicker/commit/a36270ce9177139df6f605dba3a459e9b042013e))
- **cli:** address QA review findings for exit code implementation ([abbb955](https://github.com/d-zero-dev/nitpicker/commit/abbb955e32b296d306aea9682ed7b8507725ad57))
- **cli:** address remaining QA review findings ([c07b4e0](https://github.com/d-zero-dev/nitpicker/commit/c07b4e0ef6084f4f34dbc9de0518d5ee634e13a5))
- **cli:** QA review fixes for pipeline command ([ab9fe4f](https://github.com/d-zero-dev/nitpicker/commit/ab9fe4f7bcdc32131b3cd670791e278ef46c359a))
- **cli:** update crawl error test to match CrawlAggregateError implementation ([690da07](https://github.com/d-zero-dev/nitpicker/commit/690da0729d223213eba85ed98382e983f36709da))
- **core:** address QA review findings for analyze error handling ([6078a62](https://github.com/d-zero-dev/nitpicker/commit/6078a6284df5857ec1fa5aea4d775bf79a40cd20))
- **core:** prevent analyze results from being silently empty ([08e9043](https://github.com/d-zero-dev/nitpicker/commit/08e9043c61d16cbdd12ad1a4c905f1417db68cce)), closes [#35](https://github.com/d-zero-dev/nitpicker/issues/35)
- crawl コマンドの入力バリデーション強化 ([9b41a74](https://github.com/d-zero-dev/nitpicker/commit/9b41a7408b7c020d6181aaee926c5ee612ffe0c3)), closes [#17](https://github.com/d-zero-dev/nitpicker/issues/17)
- **crawler:** Archive 書き込みの一貫性を保証する ([7cd3e32](https://github.com/d-zero-dev/nitpicker/commit/7cd3e3299f3129bcc43033d9f9fd011e067a78d7)), closes [#10](https://github.com/d-zero-dev/nitpicker/issues/10)
- **crawler:** clean up partial copy on fallback failure and add missing tests ([4942b11](https://github.com/d-zero-dev/nitpicker/commit/4942b113385c9c4bf3d083e61f0a1bd461353d07))
- **crawler:** fall back to cp+remove when fs.rename throws EPERM or EXDEV ([9702ef8](https://github.com/d-zero-dev/nitpicker/commit/9702ef8ae7ebb155a4d58aaa1aa040a887074801)), closes [#33](https://github.com/d-zero-dev/nitpicker/issues/33)
- **crawler:** improve crawl progress display to show done/found/remaining ([a950208](https://github.com/d-zero-dev/nitpicker/commit/a9502088ad84c521c52cdfb5476ba0e535db3a5f)), closes [#37](https://github.com/d-zero-dev/nitpicker/issues/37)
- **crawler:** QA レビュー指摘事項を修正 ([d5da50f](https://github.com/d-zero-dev/nitpicker/commit/d5da50f271e7f69283927a22c615e5de2fd64259))
- **crawler:** serialize Archive writes with WriteQueue to prevent race condition ([50b61e4](https://github.com/d-zero-dev/nitpicker/commit/50b61e4d75f3ede4cd92b298feec3accb8ed5c0a)), closes [#11](https://github.com/d-zero-dev/nitpicker/issues/11)
- **e2e:** increase CI timeouts and guard cleanup against undefined results ([a2aaa5b](https://github.com/d-zero-dev/nitpicker/commit/a2aaa5b0d8eb992b499a5cae198318ff80f395b8))
- E2Eテストの条件付きアサーションを無条件アサーションに修正 ([6293f55](https://github.com/d-zero-dev/nitpicker/commit/6293f55f8e4db434f8b2875906b6f6ad78b2af1c)), closes [#16](https://github.com/d-zero-dev/nitpicker/issues/16)
- **github:** run corepack enable before setup-node for yarn cache ([ccc60a4](https://github.com/d-zero-dev/nitpicker/commit/ccc60a48cd0769bf1f4907c0ce496b95085f8bfd))
- index.ts 禁止ルール違反を解消 ([b5d3cda](https://github.com/d-zero-dev/nitpicker/commit/b5d3cdab633c16fa73cedc4cc92ab18609312940)), closes [#15](https://github.com/d-zero-dev/nitpicker/issues/15)
- PdMレビュー指摘の修正 ([f68ac54](https://github.com/d-zero-dev/nitpicker/commit/f68ac541d66e2c897e8a8a27d832b11e482f5a03))
- QAレビュー指摘事項の一括修正 ([e461a09](https://github.com/d-zero-dev/nitpicker/commit/e461a0991359ddc151a22fbd310b67417c0f693d))
- remove remaining non-null assertions and strengthen test assertions ([75364a5](https://github.com/d-zero-dev/nitpicker/commit/75364a5003c8c829f3949322354c308bbd9a5d78))
- remove stale zod entry from lockfile ([658fc38](https://github.com/d-zero-dev/nitpicker/commit/658fc381cea336b82590a6469167baab5238181b))
- replace duplicate abort test with meaningful coverage ([22afac4](https://github.com/d-zero-dev/nitpicker/commit/22afac42086c896c5fd5074aea592cac3d27ddb5))
- **repo:** track **mock** directory to include mock.sqlite in CI ([7d5d629](https://github.com/d-zero-dev/nitpicker/commit/7d5d62998ba61bf3eb3bb6b4722d1065d412b3fc))
- resolve TS2589 and TS2339 build errors in mcp-server ([d20c8ad](https://github.com/d-zero-dev/nitpicker/commit/d20c8adc1c89cde2c09c0b97ee8fd0ae663c4931))
- URL バリデーションを全入力パスに適用 ([3e0c1f1](https://github.com/d-zero-dev/nitpicker/commit/3e0c1f18d933fc2d03d63e33f76a752ada354e3b))

### Features

- **cli:** add --all, --verbose, --silent flags to report command ([574764a](https://github.com/d-zero-dev/nitpicker/commit/574764a3a44f04177f50c55689b620b53e2387d2)), closes [#3](https://github.com/d-zero-dev/nitpicker/issues/3)
- **cli:** add --output (-o) flag to crawl command ([fcbebc8](https://github.com/d-zero-dev/nitpicker/commit/fcbebc8b91e04f0e1b89d4ed02a18f259c76925a)), closes [#5](https://github.com/d-zero-dev/nitpicker/issues/5)
- **cli:** add --plugin flag and non-TTY fallback to analyze command ([d9e28ba](https://github.com/d-zero-dev/nitpicker/commit/d9e28badb4e615b1a97c5283752ebbd3d8fb2885)), closes [#2](https://github.com/d-zero-dev/nitpicker/issues/2)
- **cli:** add error handling and verbose support to analyze and report commands ([b9e79b9](https://github.com/d-zero-dev/nitpicker/commit/b9e79b9b06bc4bd4154eee4658f5981debbcae81))
- **cli:** add pipeline subcommand for sequential crawl → analyze → report execution ([b0e1494](https://github.com/d-zero-dev/nitpicker/commit/b0e14943e5e2229d478af626110f896a9d5be80e)), closes [#7](https://github.com/d-zero-dev/nitpicker/issues/7)
- **cli:** add plugin option CLI flags to analyze command ([a504717](https://github.com/d-zero-dev/nitpicker/commit/a5047176833691a2bbd89c3320ac0f7b2ebdf813)), closes [#4](https://github.com/d-zero-dev/nitpicker/issues/4)
- **cli:** improve exit code granularity for CI/CD pipelines ([57d67cb](https://github.com/d-zero-dev/nitpicker/commit/57d67cb4c6077b0a4c535fddccb7717acd05385d)), closes [#36](https://github.com/d-zero-dev/nitpicker/issues/36)
- implement .nitpicker archive query MCP server ([#21](https://github.com/d-zero-dev/nitpicker/issues/21)) ([9f0f407](https://github.com/d-zero-dev/nitpicker/commit/9f0f4079219c97990724a75cd04fcf41ca1ac82d))
- reuse extracted archive when same file is opened multiple times ([7316e87](https://github.com/d-zero-dev/nitpicker/commit/7316e878cd75d5dd53b0927fe0cc9432fb2bb5a2))

### Reverts

- **ci:** remove E2E job from CI workflow ([eaa5215](https://github.com/d-zero-dev/nitpicker/commit/eaa52153bc9248b3a8ee5501fe51019c8743a802)), closes [#13](https://github.com/d-zero-dev/nitpicker/issues/13)
- remove out-of-scope changes (report-google-sheets tests, docs) ([c54f14f](https://github.com/d-zero-dev/nitpicker/commit/c54f14f5782399f5284a506a6e317dab146b87fe)), closes [#13](https://github.com/d-zero-dev/nitpicker/issues/13)

## [0.4.4](https://github.com/d-zero-dev/nitpicker/compare/v0.4.3...v0.4.4) (2026-03-02)

### Bug Fixes

- **crawler:** add missing userAgent and ignoreRobots columns to info table schema ([e62776d](https://github.com/d-zero-dev/nitpicker/commit/e62776dea5945ae58e9d547aa3bfc49fc63bae13))

## [0.4.3](https://github.com/d-zero-dev/nitpicker/compare/v0.4.2...v0.4.3) (2026-03-02)

### Bug Fixes

- add files field to all package.json to explicitly include lib/ in npm packages ([d1a7625](https://github.com/d-zero-dev/nitpicker/commit/d1a76255dc5af5f6a12cdef275e473ab637e1cbb)), closes [#20](https://github.com/d-zero-dev/nitpicker/issues/20)
- explicitly include bin directory in @nitpicker/cli files field ([514cea6](https://github.com/d-zero-dev/nitpicker/commit/514cea672c1b471cfd40f65decbcbeae771adc40))

## [0.4.2](https://github.com/d-zero-dev/nitpicker/compare/v0.4.1...v0.4.2) (2026-02-27)

**Note:** Version bump only for package nitpicker-monorepo

## [0.4.1](https://github.com/d-zero-dev/nitpicker/compare/v0.4.0...v0.4.1) (2026-02-27)

**Note:** Version bump only for package nitpicker-monorepo
