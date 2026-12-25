# e2e fixtures

## `report-query-fixture.nitpicker`

A small, committed `.nitpicker` archive used by `report.e2e.ts`,
`query.e2e.ts` and `body-hash-stored-parity.e2e.ts`. Unlike every other e2e
test in this suite, those never
re-fetch anything from a live server — `report`/`query` only read a
completed archive — so a static fixture avoids paying for a live crawl on
every run and keeps the tested content independent of `basic.ts`'s routes
changing. `yarn bench:smoke` and `scripts/viewer-read-model-golden.spec.mjs`
read it too.

Produced by a real crawl of this package's own `basic.ts` routes (`/` and
`/about` — no external site, no client data), with the viewer read model
built in, then repacked with `tar`'s `portable: true` option to strip
OS-specific tar header metadata (owner/group name, `ctime`/`atime`) that the
production archive writer
(`packages/@nitpicker/archive/src/filesystem/tar.ts`) does not
strip by default.

`body-hash-stored-parity.e2e.ts` also reads it: its `page_meta.body_hash`
values were computed by the JavaScript body-hash stages
(`packages/@nitpicker/archive/src/body-hash/`), not by the `@nitpicker/core`
native addon, and the test checks that the addon recomputes them exactly.
Keep those values JavaScript-computed when regenerating:

- `viewer-build --force` leaves existing `body_hash` values untouched (the
  backfill only fills `NULL`s), so the read-model-only path below is safe.
- A fresh crawl writes addon-computed values, after which the test would only
  compare the addon with itself. If a re-crawl is unavoidable, rewrite each
  page's `body_hash` from its stored HTML with the JavaScript stages before
  repacking.

Baked-in URLs (used verbatim by both e2e tests' `--urls` lists):

- `http://localhost:49375` — the root page (`status: 200`, title "Test Top").
- `http://localhost:49375/about` — the about page (`status: 200`, title "About").

### Regenerating

Needed when the archive format version changes (`REQUIRED_FORMAT_VERSION`), when
`VIEWER_READ_MODEL_SCHEMA_VERSION` is bumped (the baked-in read model becomes
stale, and `report` and `query inbound-links` refuse to run on it), or when the
fixture needs different content.

If only the read model went stale, a fresh crawl is not required: run
`viewer-build --force` against a copy of the committed fixture, then repack it
with `portable: true` as described below. For different content (or a schema
change `viewer-build` cannot migrate), regenerate from a crawl. From the repo
root, with the
built CLI (`yarn build` first) and the test server running:

```sh
node --experimental-vm-modules -e "
import('node:child_process').then(async ({ execFileSync }) => {
  const cwd = '/tmp/nitpicker-fixture-gen';
  const cli = process.cwd() + '/packages/@nitpicker/cli/bin/nitpicker.js';
  execFileSync('mkdir', ['-p', cwd]);
  execFileSync(process.execPath, [cli, 'crawl',
    'http://localhost:<TEST_SERVER_PORT>/', '--silent', '--no-image', '--no-fetch-external'], { cwd });
  // find the resulting *.nitpicker in cwd, then:
  execFileSync(process.execPath, [cli, 'viewer-build',
    '<path-to-that-file>', '--force'], { cwd });
});
"
```

Then repack it with `tar`'s Node API (`portable: true`) instead of copying
the crawl output directly — the raw output still carries this machine's OS
username in its tar header:

```js
import { create } from 'tar';
import path from 'node:path';

const dir = '<crawl output directory, e.g. cwd/localhost-.../>';
await create(
	{
		gzip: false,
		cwd: path.dirname(dir),
		file: '<output path>',
		preservePaths: false,
		portable: true,
	},
	[path.basename(dir)],
);
```

Verify the result contains no OS-specific strings before committing
(`grep -a <your-username> report-query-fixture.nitpicker` should find
nothing), and update the "Baked-in URLs" section above if the port or
content changed.
