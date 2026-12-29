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


# [0.26.0](https://github.com/d-zero-dev/nitpicker/compare/v0.25.2...v0.26.0) (2026-12-25)

* refactor(viewer)!: drop the unused max-excluded-depth from the summary ([3af3d0d](https://github.com/d-zero-dev/nitpicker/commit/3af3d0d75a212c6473c34bffe1f3dd390ac4b570))

### Bug Fixes

* **deps:** update dependency @hono/node-server to v2.1.13 ([ed5b64d](https://github.com/d-zero-dev/nitpicker/commit/ed5b64d86a48bd6d94c95b7951e1cb171768d030))
* **deps:** update dependency @tanstack/react-table to v9.3.4 ([764a9d0](https://github.com/d-zero-dev/nitpicker/commit/764a9d0b21500ad1e528f02a815d2e874fccd64f))
* **deps:** update dependency @tanstack/react-table to v9.3.5 ([f6a9cb7](https://github.com/d-zero-dev/nitpicker/commit/f6a9cb7bb03b58a15098234e3ab63f1a552e05e4))
* **deps:** update dependency @tanstack/react-virtual to v3.14.32 ([5460ca5](https://github.com/d-zero-dev/nitpicker/commit/5460ca5e2e9ba2da0e09bf4cc1801ac046196159))
* **deps:** update dependency hono to v4.13.26 [security] ([ab6f100](https://github.com/d-zero-dev/nitpicker/commit/ab6f100063fb26457387fe4bc3698136bc546b28))
* **deps:** update dependency hono to v4.13.27 ([5949822](https://github.com/d-zero-dev/nitpicker/commit/59498229e9ba09a0529d9e672218d01946498dbf))
* **deps:** update dependency hono to v4.13.28 ([48695da](https://github.com/d-zero-dev/nitpicker/commit/48695daf582386b0bcadaaeb1a8efa2fc47e6b5d))
* **deps:** update dependency sigma to v4.1.2 ([a813e32](https://github.com/d-zero-dev/nitpicker/commit/a813e32c241e5a7ecc7cc1a020c3fa38e5441704))
* **deps:** update dependency sigma to v4.1.3 ([11f01b4](https://github.com/d-zero-dev/nitpicker/commit/11f01b4f1cb2dd151e61844d0afcf8cb72b9f66e))
* **deps:** update react ([0f699d6](https://github.com/d-zero-dev/nitpicker/commit/0f699d6ad684b5e325478ff28767834e150aea37))
* **deps:** update tanstack ([7d73eb7](https://github.com/d-zero-dev/nitpicker/commit/7d73eb7fae97d13f6da7148c04a3e618ba56b8f8))
* **viewer:** call the counts of the main content characters ([c078fa0](https://github.com/d-zero-dev/nitpicker/commit/c078fa0131985ae7624838cd4646c22df6c65583))
* **viewer:** use common terms in the messages of the viewer ([858c3cf](https://github.com/d-zero-dev/nitpicker/commit/858c3cf3b8b84c06e5abae40300f115117da1c96))

### BREAKING CHANGES

* the response of `/api/summary` has no `maxExcludedDepth` anymore,
  and the summary view does not show it. No replacement is needed, because the value
  never had an effect.


## [0.25.2](https://github.com/d-zero-dev/nitpicker/compare/v0.25.1...v0.25.2) (2026-12-03)

### Bug Fixes

* **deps:** update dependency hono to v4.13.22 ([17ab7a8](https://github.com/d-zero-dev/nitpicker/commit/17ab7a824daa69db5da8cd87016060e56840b294))
* **deps:** update dependency hono to v4.13.23 ([b015d15](https://github.com/d-zero-dev/nitpicker/commit/b015d155a83043c6646c2b760e86661bb35180bd))
* **deps:** update hono ([9541c67](https://github.com/d-zero-dev/nitpicker/commit/9541c673909c8973b2f0b7f38fe9764768c86407))
* **deps:** update react ([4659640](https://github.com/d-zero-dev/nitpicker/commit/4659640ec2713d362b09cd18e3b5661aae7ae761))
* **deps:** update tanstack ([b7fa02e](https://github.com/d-zero-dev/nitpicker/commit/b7fa02ec8ebaa5b5457609ab5f18881b098ec1db))


## [0.25.1](https://github.com/d-zero-dev/nitpicker/compare/v0.25.0...v0.25.1) (2026-11-13)

**Note:** Version bump only for package @nitpicker/viewer

# [0.25.0](https://github.com/d-zero-dev/nitpicker/compare/v0.24.0...v0.25.0) (2026-10-28)

### Features

- **query:** rank URLs with the native total-order key ([c5765e4](https://github.com/d-zero-dev/nitpicker/commit/c5765e471987fb74b9f483fd992a971ab233550a))

# [0.24.0](https://github.com/d-zero-dev/nitpicker/compare/v0.23.1...v0.24.0) (2026-10-07)

### Bug Fixes

- **viewer:** ignore a whitespace-only directory on the live /api/pages path ([acf14e4](https://github.com/d-zero-dev/nitpicker/commit/acf14e4038676883443fccff7b27caede8b1a2f8)), closes [#412](https://github.com/d-zero-dev/nitpicker/issues/412)

## [0.23.1](https://github.com/d-zero-dev/nitpicker/compare/v0.23.0...v0.23.1) (2026-10-06)

**Note:** Version bump only for package @nitpicker/viewer

# [0.23.0](https://github.com/d-zero-dev/nitpicker/compare/v0.22.2...v0.23.0) (2026-10-05)

### Bug Fixes

- **query:** scope Summary to the Page List row universe ([945e692](https://github.com/d-zero-dev/nitpicker/commit/945e692c189d8a690fe9274c0b34174e65a077a6)), closes [#370](https://github.com/d-zero-dev/nitpicker/issues/370)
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

- **crawler,cli:** run page template classification as a standard crawl-end step ([1d810df](https://github.com/d-zero-dev/nitpicker/commit/1d810df0eacf6e96ee4f5e6b62f8e8d365d53de4))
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

**Note:** Version bump only for package @nitpicker/viewer

## [0.22.1](https://github.com/d-zero-dev/nitpicker/compare/v0.22.0...v0.22.1) (2026-09-18)

**Note:** Version bump only for package @nitpicker/viewer

# [0.22.0](https://github.com/d-zero-dev/nitpicker/compare/v0.21.0...v0.22.0) (2026-09-17)

### Features

- **viewer:** add Redirect To column and isRedirectSource filter, adopt viewer_pages schema v33 ([6249824](https://github.com/d-zero-dev/nitpicker/commit/62498249b64fd106cb98caa4b94516e6146b1dca))
- **viewer:** surface imageScan filter, badges, and page-detail display ([cd8ec3b](https://github.com/d-zero-dev/nitpicker/commit/cd8ec3b57c14588a33682e6004dd9428227d99f2))

# [0.21.0](https://github.com/d-zero-dev/nitpicker/compare/v0.20.0...v0.21.0) (2026-08-27)

### Bug Fixes

- **viewer:** keep only http(s) hrefs in static HTML reports ([576563f](https://github.com/d-zero-dev/nitpicker/commit/576563f5a487f7756c3c3b5d09424a626a3b2edd))

### Features

- **viewer:** add static HTML report document renderer ([cd145c1](https://github.com/d-zero-dev/nitpicker/commit/cd145c1b010238a7b9d04ede7de4304764693d08))
- **viewer:** highlight missing resources, 400+ statuses, and console errors ([aa9d1b4](https://github.com/d-zero-dev/nitpicker/commit/aa9d1b42c1d45f356a9c559602aff83df81c782b))

# [0.20.0](https://github.com/d-zero-dev/nitpicker/compare/v0.19.0...v0.20.0) (2026-08-26)

**Note:** Version bump only for package @nitpicker/viewer

# [0.19.0](https://github.com/d-zero-dev/nitpicker/compare/v0.18.1...v0.19.0) (2026-08-19)

### Bug Fixes

- **viewer:** avoid self-shadowing Error in technology-star-chart story ([bd98a64](https://github.com/d-zero-dev/nitpicker/commit/bd98a648f813c5fbefe7e8dc310fdc4641e94d33))

### Features

- **viewer:** add /technologies screen and technology drill-downs ([9bd1dad](https://github.com/d-zero-dev/nitpicker/commit/9bd1dad6ef57332d832b6ca2330f05166a346480))
- **viewer:** add a Fetching story for TopBar loading indicator ([e4e8e02](https://github.com/d-zero-dev/nitpicker/commit/e4e8e02a8c9e561f27ee2c814a44a11533930b97))
- **viewer:** add Storybook for presentational components ([80f5255](https://github.com/d-zero-dev/nitpicker/commit/80f5255ca3d270b3485f5ebafaff935ec30f73a7))
- **viewer:** add Storybook stories for the new presentational components ([4bbef0d](https://github.com/d-zero-dev/nitpicker/commit/4bbef0d9205bc24f9c30e4f77e479beca4019781))
- **viewer:** componentize views and improve table/tree UX ([096f6fd](https://github.com/d-zero-dev/nitpicker/commit/096f6fd89887733587829c84eb4e3834ffdd89a8))
- **viewer:** migrate table components to TanStack Table v9 native API ([462d999](https://github.com/d-zero-dev/nitpicker/commit/462d999f8686e00c1b522e0dde230f43e79ad6db))
- **viewer:** observe cold-connection archive extraction and URL sort (issue [#294](https://github.com/d-zero-dev/nitpicker/issues/294)) ([1e46c67](https://github.com/d-zero-dev/nitpicker/commit/1e46c67820f31c737e8090600a0452416c62de7a))

## [0.18.1](https://github.com/d-zero-dev/nitpicker/compare/v0.18.0...v0.18.1) (2026-08-12)

**Note:** Version bump only for package @nitpicker/viewer

# [0.18.0](https://github.com/d-zero-dev/nitpicker/compare/v0.17.0...v0.18.0) (2026-08-11)

### Features

- **viewer:** replace Duplicate Clusters view with Crawl Suppression ([7c173ef](https://github.com/d-zero-dev/nitpicker/commit/7c173efcaa14d1bddb6b6e8fd9daf30b714cb7e2))

# [0.17.0](https://github.com/d-zero-dev/nitpicker/compare/v0.16.0...v0.17.0) (2026-08-09)

### Bug Fixes

- **viewer:** add a real isDedupeCapped column so its filter button renders ([6f8f0b3](https://github.com/d-zero-dev/nitpicker/commit/6f8f0b3147283c5d2606dedee59fbbe0077c43f4))

### Features

- **viewer:** add isDedupeCapped filter and page-detail display ([962baee](https://github.com/d-zero-dev/nitpicker/commit/962baee427fb95c8333d7d2fafa7042c7b879505))
- **viewer:** display crawl exclude settings on the summary view ([e400b40](https://github.com/d-zero-dev/nitpicker/commit/e400b403bfa6756d2c114807c34687b746a41cad))

# [0.16.0](https://github.com/d-zero-dev/nitpicker/compare/v0.15.0...v0.16.0) (2026-08-07)

### Bug Fixes

- **viewer:** build the e2e read model and stop retrying deterministic refusals ([5a3247a](https://github.com/d-zero-dev/nitpicker/commit/5a3247a5dec63476b13a747c3adff94166282443))
- **viewer:** show npx @nitpicker/cli in command hints ([4780b7a](https://github.com/d-zero-dev/nitpicker/commit/4780b7af01009a79b00f01501ec8921d26af2612))
- **viewer:** treat an empty ?lang= value as no filter, not zero rows ([f2a2253](https://github.com/d-zero-dev/nitpicker/commit/f2a2253b4a587f1e814d1aa6e9db9aaedb1fcf30)), closes [#252](https://github.com/d-zero-dev/nitpicker/issues/252)

### Features

- **viewer:** add Duplicate Clusters view for issue [#208](https://github.com/d-zero-dev/nitpicker/issues/208) ([7cb87f1](https://github.com/d-zero-dev/nitpicker/commit/7cb87f1027d382dda36dd10c2ebee9d583d0f8d1))
- **viewer:** add redirect-loop error kind label (en/ja) ([65a55f3](https://github.com/d-zero-dev/nitpicker/commit/65a55f3e5ffe21f0888e89e1a7dcaf70cf8e0783))
- **viewer:** convert remaining boolean/lang filters from radio to OR checkboxes ([09ea0e9](https://github.com/d-zero-dev/nitpicker/commit/09ea0e9c04dc78d42437b0e1261a1098aeda8832))
- **viewer:** refuse stale read models with guidance instead of silent live fallback ([35fa0ab](https://github.com/d-zero-dev/nitpicker/commit/35fa0ab0df7f4e64434e0712c3529f22079929c8))
- **viewer:** render the inventory-seed 404 row in the summary status histogram ([6ed9f08](https://github.com/d-zero-dev/nitpicker/commit/6ed9f08e02d8d771eea3e6a97cf78ca62101d681))
- **viewer:** switch enum table filters from radio to OR checkboxes ([6a4e68e](https://github.com/d-zero-dev/nitpicker/commit/6a4e68ec420a6b1b6b4f51a421659c4075da0b5a))

# [0.15.0](https://github.com/d-zero-dev/nitpicker/compare/v0.14.0...v0.15.0) (2026-07-30)

### Bug Fixes

- **query:** show directory distribution instead of single common prefix ([9429e17](https://github.com/d-zero-dev/nitpicker/commit/9429e1776b3926401ba8ab1dbb892ae0aa5168f5))

### Features

- **viewer:** add Console Logs view, Page Detail section, and Summary badges ([00397ad](https://github.com/d-zero-dev/nitpicker/commit/00397ad1b9d7feebb65bedfa5b65a69343647573))
- **viewer:** add dedicated inbound-links view and Page Detail count ([868bd13](https://github.com/d-zero-dev/nitpicker/commit/868bd139182129d8e17ef15cb5f178767d55f01a))
- **viewer:** add template cluster analysis view ([0529d0e](https://github.com/d-zero-dev/nitpicker/commit/0529d0ebef3ae2b44bda84910e9028647497f2ed))
- **viewer:** show cluster selection reason in the template clusters view ([8c790d2](https://github.com/d-zero-dev/nitpicker/commit/8c790d20b0c2beb01af1e0a32dc370d6c2c3fb77))
- **viewer:** show cluster-selection evidence on the template clusters view ([7db2ceb](https://github.com/d-zero-dev/nitpicker/commit/7db2cebebaa256bc4b263e9016d5ca475d08986a))
- **viewer:** show network-outage attribution in Summary and Errors views ([aa40798](https://github.com/d-zero-dev/nitpicker/commit/aa40798d71c1ec2f051a9c494a7d1314f19bada2))

# [0.14.0](https://github.com/d-zero-dev/nitpicker/compare/v0.13.0...v0.14.0) (2026-07-24)

### Features

- **viewer:** add collapse-to-depth and sort-order controls to directory tree ([8e60549](https://github.com/d-zero-dev/nitpicker/commit/8e605496698b5cfb131bd4088154b3022172b759))
- **viewer:** add directory tree UI ([ff8e369](https://github.com/d-zero-dev/nitpicker/commit/ff8e36932ea13f57d05c5c6ebf7c3022028e39dd)), closes [#156](https://github.com/d-zero-dev/nitpicker/issues/156) [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **viewer:** add folder icons and move expand arrow to row end ([51f2492](https://github.com/d-zero-dev/nitpicker/commit/51f2492477d641345a710cb1b6b1822d9f43db89))
- **viewer:** add templateKey column and filter to the Pages list ([789b2e8](https://github.com/d-zero-dev/nitpicker/commit/789b2e83f40341b8dd8e4c07d4e4ee907e0a4f86))
- **viewer:** show a directory-filter notice above the Pages table ([2d737e4](https://github.com/d-zero-dev/nitpicker/commit/2d737e46073ecef56e22d3c47ca81bf86ed10189))
- **viewer:** show main-content columns, sorting, and detail section ([2937af3](https://github.com/d-zero-dev/nitpicker/commit/2937af3d4da44ede205687ceee9a5ea52e433f4b))
- **viewer:** simplify directory tree to a single pane, delegate pages to /pages ([9b5ba00](https://github.com/d-zero-dev/nitpicker/commit/9b5ba00e388fa35cd2381166dafe88da076697c7))

# [0.13.0](https://github.com/d-zero-dev/nitpicker/compare/v0.12.0...v0.13.0) (2026-07-21)

### Bug Fixes

- chain populate-migration into crawler write path and reader spec ordering ([e9cc84e](https://github.com/d-zero-dev/nitpicker/commit/e9cc84e6054cb5596fc63db0a6ebb83af78eb95a)), closes [#196](https://github.com/d-zero-dev/nitpicker/issues/196)
- **deps:** update dependency @hono/node-server to v2.0.8 ([#188](https://github.com/d-zero-dev/nitpicker/issues/188)) ([12158ed](https://github.com/d-zero-dev/nitpicker/commit/12158ed4ead4da406405536bbe81b8e1beae3049))
- **deps:** update dependency @tanstack/react-query to v5.101.2 ([#170](https://github.com/d-zero-dev/nitpicker/issues/170)) ([d88c73d](https://github.com/d-zero-dev/nitpicker/commit/d88c73dc9edddc4d3b9d2b5b6d22a7ad8992541c))
- **deps:** update dependency @tanstack/react-virtual to v3.14.4 ([6967bc7](https://github.com/d-zero-dev/nitpicker/commit/6967bc7d5a471687d071313d2599b9ad44d9d16d))
- **deps:** update dependency @tanstack/react-virtual to v3.14.5 ([#180](https://github.com/d-zero-dev/nitpicker/issues/180)) ([3fb0993](https://github.com/d-zero-dev/nitpicker/commit/3fb0993042ea39adbaf378a714c1ba0ad47deba5))
- **deps:** update dependency @tanstack/react-virtual to v3.14.6 ([#223](https://github.com/d-zero-dev/nitpicker/issues/223)) ([afdb582](https://github.com/d-zero-dev/nitpicker/commit/afdb58224ec91bde91ab682e14cddb36dc0a376b))
- **deps:** update dependency hono to v4.12.28 ([a251de2](https://github.com/d-zero-dev/nitpicker/commit/a251de25551f372aae6ae58d50ef4a3aa6a6191c))
- **deps:** update dependency hono to v4.12.29 ([#219](https://github.com/d-zero-dev/nitpicker/issues/219)) ([b9244a6](https://github.com/d-zero-dev/nitpicker/commit/b9244a651e34d378e248c737c6f0e4602f9b66a4))
- **deps:** update dependency hono to v4.12.30 ([3f74d63](https://github.com/d-zero-dev/nitpicker/commit/3f74d631b64d2ea9f59eae73cbe2c6fc73a37aaa))
- **deps:** update dependency react-router to v8.1.0 ([c39397a](https://github.com/d-zero-dev/nitpicker/commit/c39397a9b035547ba0e907cd9412f3715e19c6f5))
- **deps:** update dependency react-router to v8.2.0 ([#213](https://github.com/d-zero-dev/nitpicker/issues/213)) ([9d2cb3e](https://github.com/d-zero-dev/nitpicker/commit/9d2cb3edd57b76f4abe0afe4bd77927258e00d66))
- **query,viewer:** restore header-presence data on the viewer_pages fast path ([e6b2617](https://github.com/d-zero-dev/nitpicker/commit/e6b2617bb91f4e186ed4c420bcfa9f33b4b97fe5))
- **viewer:** disambiguate shared filter-popover e2e test on /broken-links ([6252b76](https://github.com/d-zero-dev/nitpicker/commit/6252b7637ba75e58ff83aba14a32155f44cc0562))
- **viewer:** honor default radio filter state ([207b0d9](https://github.com/d-zero-dev/nitpicker/commit/207b0d9f91a0599c025809e0d918e68d8df53218))
- **viewer:** make error-kinds-cache options-aware for the host×kind reshape ([53818cc](https://github.com/d-zero-dev/nitpicker/commit/53818cc046c690ed227a14e001fb2c5e7457e6d3))
- **viewer:** reproduce SQL host/kind tie-break in error-kinds-cache ([33072fa](https://github.com/d-zero-dev/nitpicker/commit/33072fab58662bce6bc53cf1f144229dbe0db940))
- **viewer:** resolve remaining lint warnings ([39637ef](https://github.com/d-zero-dev/nitpicker/commit/39637ef3fd987a962cf2201b04887affec14f915))
- **viewer:** update DuplicatesView for the /api/duplicates envelope response ([146678a](https://github.com/d-zero-dev/nitpicker/commit/146678a2ca2ac2e2486e7779a4b9e2646ede00e6))

- feat(viewer)!: fold Headers into Pages, split Links into Broken/External Links ([aae6125](https://github.com/d-zero-dev/nitpicker/commit/aae6125556fe1dc96d6260be852c2bf15a735ced))

### Features

- **cli:** expose directory tree endpoints in the viewer ([cc630ae](https://github.com/d-zero-dev/nitpicker/commit/cc630aea8b0f21864c3d222898f118e240f42f01)), closes [#107](https://github.com/d-zero-dev/nitpicker/issues/107)
- **cli:** link Connection Failures sample URLs to Page Detail ([340b3e0](https://github.com/d-zero-dev/nitpicker/commit/340b3e04808f23c4fe7de18cf12c59206cc11069))
- **cli:** rebuild connection failures view as sortable host×kind table ([55fe53f](https://github.com/d-zero-dev/nitpicker/commit/55fe53f9c89c5b2b0c82b954bd99849ec6388f91))
- **repo:** precompute isolated and graph viewer reads ([577cce6](https://github.com/d-zero-dev/nitpicker/commit/577cce6d13c583a1b0224a3bb55b50bff722420b))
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

### BREAKING CHANGES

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

# [0.12.0](https://github.com/d-zero-dev/nitpicker/compare/v0.11.0...v0.12.0) (2026-07-01)

### Bug Fixes

- **viewer:** default-cap /api/graph + persist result so large archives stop returning Invalid string length ([6196051](https://github.com/d-zero-dev/nitpicker/commit/619605105f72c6f01c01830a0008ce58e6529813))
- **viewer:** promote pageSize to a first-class URL query (parity with page) ([a1b3f9e](https://github.com/d-zero-dev/nitpicker/commit/a1b3f9ef9fd12f779634cb59f27f4129af2b175e))
- **viewer:** show refetch feedback so Pager clicks feel immediate ([2c71a4a](https://github.com/d-zero-dev/nitpicker/commit/2c71a4a5ab6f787fed2c6a5a0573610aa9a75774))

- feat(viewer)!: switch list views to MPA pagination by default, virtual scroll opt-in ([7fd00db](https://github.com/d-zero-dev/nitpicker/commit/7fd00db3e4f0ee16ebbb9e68b931bc45c19dee46))

### Features

- **query,viewer:** subdivide status=-1 by errorKind in Summary ([cd9a85b](https://github.com/d-zero-dev/nitpicker/commit/cd9a85bc4ac0c168f6c5760e18d92f4a64b022a7))
- **viewer:** isolated-clusters view + infinite-scroll isolated-pages + retire orphaned chip ([711e434](https://github.com/d-zero-dev/nitpicker/commit/711e43441707c3267b309366c38a4a9295dff6ca))
- **viewer:** per-archive precompute caches drop isolated-\* / page-links to single-digit-ms ([096bd29](https://github.com/d-zero-dev/nitpicker/commit/096bd29dcb4cdc50435859ee10a71ea0205d08b7))
- **viewer:** per-archive process cache for getSummary — warm hits return in ms ([fc453d7](https://github.com/d-zero-dev/nitpicker/commit/fc453d792979e068f811473b89162dbd9a69d5f3))
- **viewer:** persist precomputed caches to disk across restarts ([101e6ae](https://github.com/d-zero-dev/nitpicker/commit/101e6aeb59f7ffc2e5f1d6c327b2806f6d360019)), closes [#98](https://github.com/d-zero-dev/nitpicker/issues/98)
- **viewer:** translate client-blocked error kind label ([8262caf](https://github.com/d-zero-dev/nitpicker/commit/8262caf54883b8b17d2544a035b0af7a6465cdf8))
- **viewer:** translate new ErrorKind buckets for the Errors view ([c2a9e03](https://github.com/d-zero-dev/nitpicker/commit/c2a9e031ea402838ff625910e229ed6ef961ec26))

### BREAKING CHANGES

- the viewer's default list-mode is now MPA pagination
  instead of infinite scroll. Operators can revert per-tab via the TopBar
  mode toggle; the preference persists in localStorage
  (`nitpicker-pagination-mode`, `nitpicker-page-size`). 0.x semver — no
  migration guide required.

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>

# [0.11.0](https://github.com/d-zero-dev/nitpicker/compare/v0.9.0...v0.11.0) (2026-06-18)

### Features

- **viewer:** accept stub directories and distinguish live vs interrupted crawls ([6e64fe5](https://github.com/d-zero-dev/nitpicker/commit/6e64fe5afd55b25c5118acc449e925d07cda9e99))
- **viewer:** add an Errors view for crawl-failure causes ([7e181d6](https://github.com/d-zero-dev/nitpicker/commit/7e181d670ec1b90ccfc987852a0cf160fbc75bec))
- **viewer:** add content-type filter and distribution chart ([f719bb2](https://github.com/d-zero-dev/nitpicker/commit/f719bb261560757ff8abc05397726af041ed775f))
- **viewer:** add footer badge styles for stub-mode crawl state ([da79f10](https://github.com/d-zero-dev/nitpicker/commit/da79f10ddde62022de7767ac572412007d48d021))
- **viewer:** add local browser viewer for .nitpicker archives ([dbc5427](https://github.com/d-zero-dev/nitpicker/commit/dbc5427acbdf7b1646a7040678fa014a389ef836))
- **viewer:** expose isolated-pages and unused-resources surfaces ([f4939ed](https://github.com/d-zero-dev/nitpicker/commit/f4939edc295887383463c3a5b4ede303e0ca173e))
- **viewer:** redesign summary cards, legend layout, and content-type swatches ([710734f](https://github.com/d-zero-dev/nitpicker/commit/710734f9560fa6a5b09f85601d3e85ba6a8dc042))
- **viewer:** rework summary bars and add macOS-style content-type stacked bar ([fa35ea5](https://github.com/d-zero-dev/nitpicker/commit/fa35ea5e545ad8b8db23dfb53b21d6b473846ca7))
