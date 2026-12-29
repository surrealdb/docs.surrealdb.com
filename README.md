
<p align="center">
    <a href="https://surrealdb.com#gh-dark-mode-only" target="_blank">
        <img width="300" src="https://surrealdb.com/static/logo/dark.svg" alt="SurrealDB Logo">
    </a>
	<a href="https://surrealdb.com#gh-light-mode-only" target="_blank">
        <img width="300" src="https://surrealdb.com/static/logo/light.svg" alt="SurrealDB Logo">
    </a>
</p>

<p align="center">The documentation for <a href="https://github.com/surrealdb/surrealdb" target="_blank">SurrealDB</a> and SurrealDB Agent Memory, served at <a href="https://surrealdb.com/docs" target="_blank">surrealdb.com/docs</a>.</p>

<br>

<p align="center">
    <a href="https://surrealdb.com/discord"><img src="https://img.shields.io/discord/902568124350599239?label=discord&style=flat-square&color=5a66f6"></a>
    &nbsp;
    <a href="https://twitter.com/surrealdb"><img src="https://img.shields.io/badge/twitter-follow_us-1d9bf0.svg?style=flat-square"></a>
    &nbsp;
    <a href="https://dev.to/surrealdb"><img src="https://img.shields.io/badge/dev-join_us-86f7b7.svg?style=flat-square"></a>
    &nbsp;
    <a href="https://www.linkedin.com/company/surrealdb/"><img src="https://img.shields.io/badge/linkedin-connect_with_us-0a66c2.svg?style=flat-square"></a>
    &nbsp;
    <a href="https://www.youtube.com/channel/UCjf2teVEuYVvvVC-gFZNq6w"><img src="https://img.shields.io/badge/youtube-subscribe-ff0000.svg?style=flat-square"></a>
</p>

<p align="center">
    <a href="https://surrealdb.com/blog"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/blog-dark.svg"><img height="24" src=".github/readme/blog-light.svg" alt="Blog"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://github.com/surrealdb/surrealdb"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/github-dark.svg"><img height="24" src=".github/readme/github-light.svg" alt="GitHub"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://www.linkedin.com/company/surrealdb/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/linkedin-dark.svg"><img height="24" src=".github/readme/linkedin-light.svg" alt="LinkedIn"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://twitter.com/surrealdb"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/x-dark.svg"><img height="24" src=".github/readme/x-light.svg" alt="X"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://www.youtube.com/channel/UCjf2teVEuYVvvVC-gFZNq6w"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/youtube-dark.svg"><img height="24" src=".github/readme/youtube-light.svg" alt="YouTube"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://dev.to/surrealdb"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/dev-dark.svg"><img height="24" src=".github/readme/dev-light.svg" alt="DEV"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://surrealdb.com/discord"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/discord-dark.svg"><img height="24" src=".github/readme/discord-light.svg" alt="Discord"></picture></a>
    &nbsp;
    &nbsp;
    <a href="https://stackoverflow.com/questions/tagged/surrealdb"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/stack-overflow-dark.svg"><img height="24" src=".github/readme/stack-overflow-light.svg" alt="Stack Overflow"></picture></a>
</p>

<br>

## Contents

- [Getting started](#getting-started)
- [Commands](#commands)
- [Before you open a pull request](#before-you-open-a-pull-request)
- [What CI checks](#what-ci-checks)
- [Writing documentation](#writing-documentation)
- [Tested examples](#tested-examples)
- [Labs](#labs)
- [File structure](#file-structure)

## Getting started

The site is built with [Vike](https://vike.dev/) and React, and its pages are Markdown and MDX files in `src/content`. You need [Bun](https://bun.sh/) 1.3 or later, and Node.js 24 for the build.

```bash
git clone https://github.com/surrealdb/docs.surrealdb.com.git
cd docs.surrealdb.com
bun install
bun run dev
```

The development server runs at [http://localhost:4321/docs](http://localhost:4321/docs) and reloads as you edit a page.

The style guide, the conventions for SurrealQL examples, and how the site is put together are in [`AGENTS.md`](AGENTS.md). Read it before your first change, whether you write by hand or with a coding agent. For a first contribution, the [good first issues](https://github.com/surrealdb/docs.surrealdb.com/issues?q=is%3Aopen+is%3Aissue+label%3A%22good+first+issue%22) have a limited scope.

## Commands

### Everyday

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the development server. |
| `bun run qa` | Format and fix what Biome can fix safely. |
| `bun run qc` | Check formatting and lint without changing anything. |
| `bun run qts` | Type-check with TypeScript. |
| `bun run check:links` | Check every internal link, anchor and short URL in `src/content`, including links that only reach their page through a redirect, the pages the product switch links to, and the cards of each section hub. |
| `bun run check:doc-tests` | Check that every SurrealQL example carries a test config that agrees with the result its page shows. `--fix` adds a config to each example without one. |
| `bun run check:cli-reference` | Check the environment variables page and the command pages against the newest stable release in the version history data: every setting has a row, every row names a real setting, or says with a `<Since>` badge which newer version it is for (`Latest` for a setting that no release has yet), and the defaults agree. Every `<OptionsTable>` row on a command page is also compared with the release: its flag has to exist, its environment variable and any default it gives have to match. |
| `bun run check:functions` | Report how the function pages compare with the built-in functions of every stable release since 3.0: functions with no page, no section or the wrong `<Since>` badge, and headings for functions no release has had. With `src/data/function-runtime.json`, it also lists the functions that a binary reports and the parser table does not, and the reverse, and the names that fail when called. A report for now, it does not fail. |
| `bun run check:keywords` | List the SurrealQL keywords of the newest release that no page mentions, from `src/data/keyword-history.json`. A keyword that a release adds usually means new syntax, so a gap here is a place to look for something undocumented. It only reports, and CI does not run it. |
| `bun run check:syntax-since` | Parse every SurrealQL example with the newest patch release of each minor version since 2.0 (`surreal +X db validate`, so each release has to be installed), then list the examples that the newest release does not parse, and the Reference examples that first parse after 3.0 under a section with no version marker. It takes about four minutes, only reports, and CI does not run it. Examples that need extensions are skipped, because `validate` cannot switch them on. |
| `bun run check:surface` | Report how the HTTP and RPC protocol pages compare with the routes and RPC methods of every stable release since 3.0: items with no heading, a wrong `<Since>` badge, or that were removed and are still mentioned. A report for now, it does not fail. |
| `bun run check:features [name]` | Report on every feature: the areas in `scripts/features.ts` such as `ml` or `mcp`, and one for each command and each function namespace. A line each by default, the parts of one feature with its name, and `--unassigned` for any command, flag, setting, route, RPC method or function that no feature claims. It shows the releases each part was in, whether the docs mention it, and whether a feature that ended is marked as gone. It only reports on the docs, but it fails when a part is in no feature and not listed in `OUT_OF_SCOPE`, which is the prompt to update `scripts/features.ts`. |
| `bun run check:duplicates` | List the pages and examples that this branch made repeat another page, compared with `main`. `--all` lists every similar pair in the docs, and `--base REF` compares with another branch. It only warns. |
| `bun run check:sdk-parity` | Check that the SDK references share the addresses of their concept pages, so the language in `/docs/reference/<sdk>/concepts/<concept>` can be swapped: every SDK needs the concepts that all of them have, and a missing page that most SDKs have must be recorded as a gap with its reason in `scripts/check-sdk-parity.ts`. Shared pages need the same title and sidebar position in every SDK, and no two pages of one SDK may share a position. |
| `bun run check:latest` | List the changes that are documented for a release that has not happened, which a page marks as `<Since v="Latest" />` (a badge that reads "Unreleased"), "From SurrealDB Latest" or "(from Latest)". Only the `latest-main` branch may carry them, so on any other branch it exits 1 and names each marker. `--list` prints them and exits 0, which gives the worklist after a release: check each change on the new binary, then write the version it shipped in or leave it for the next release. |
| `bun run check:js-snippets` | Type-check the TypeScript and JavaScript examples of the JavaScript SDK pages against the SDK's own types, which come from the `docs-js-sdk` dependency, an alias of the release that the pages call the latest. Each code block is compiled as a module of its own with a global `db`, and only errors that point at the API are reported: a missing export or property, an argument of the wrong type, or the wrong number of arguments. A block that cannot compile on its own takes `notest`. It reports the blocks this branch touched and warns, so `--all` checks every block, `--all-errors` reports every error, `--base REF` compares with another ref, and `--strict` exits 1 when anything is found. |
| `bun run check:python-snippets` | Type-check the Python examples of the Python SDK pages with Pyright against the SDK version pinned in `scripts/python-snippets/requirements.txt`, which `pip` installs into `generated/python-sdk`. Each code block is placed inside an `async def` with a WebSocket connection as `db`, and only errors that point at the API are reported: a method, attribute or `from surrealdb import` name the SDK does not have, an argument of the wrong type, a call with the wrong arguments, or Python that does not parse. An unnarrowed query result and a value that may be `None` are not reported. A block that cannot run on its own takes `notest`. It reports the blocks this branch touched and warns, so `--all` checks every block, `--all-errors` reports every error, `--base REF` compares with another ref, and `--strict` exits 1 when anything is found. |
| `bun run check:go-snippets` | Compile the Go examples of the Go SDK pages against the SDK release pinned in `scripts/go-snippets/go.mod`, which the Go toolchain downloads. Each code block becomes a package of its own: a block with a `package` line is built as it is, and any other block gets `package main`, the imports for the packages it names, a `ctx` and a `db`, and its statements inside `func main()`. Only errors that point at the API are reported: a package-qualified name that does not exist, a field or method the type does not have, the wrong number of arguments, an argument of the wrong type, or code that does not parse. A block titled `Syntax` is a signature and is skipped, and a block that cannot compile on its own takes `notest`. It reports the blocks this branch touched and warns, so `--all` checks every block, `--all-errors` reports every error, `--base REF` compares with another ref, and `--strict` exits 1 when anything is found. CI does not run it, because it needs its own toolchain, and with `--remind` it only warns when a change touches a Go example or the pinned SDK version, so run this command locally then. |
| `bun run check:rust-snippets` | Type-check the Rust examples of the Rust SDK pages with `cargo check` against the SDK release pinned in `scripts/rust-snippets/Cargo.toml`. Each code block becomes an example of a scratch crate in `generated/rust-snippets`: a block with a `fn main` is checked as it is, and any other block is placed inside an `async fn` that takes a `db`. Only errors that point at the API are reported: an unresolved import or path, a method or field the type does not have, the wrong number of arguments, or code that does not parse. A block titled `Syntax`, a block that imports a crate the scratch crate lacks, and the framework pages are skipped, and a block that cannot compile on its own takes `notest`. The first run builds the SDK, which takes a few minutes and about 700 MB, and later runs take seconds. It reports the blocks this branch touched and warns, with the same flags as the other snippet checks. CI does not run it, because it needs its own toolchain, and with `--remind` it only warns when a change touches a Rust example or the pinned SDK version, so run this command locally then. |
| `bun run check:php-snippets` | Analyse the PHP examples of the PHP SDK pages with PHPStan against the SDK release pinned in `scripts/php-snippets/composer.json` and `composer.lock`. PHP and Composer run in the `composer:2` Docker image, so only Docker has to be installed, and the first run pulls the image and installs the SDK into `generated/php-snippets`. Each code block becomes a file of a scratch project: it is placed inside a function that takes a `Surreal $db`, and the `use` lines of the page's other blocks are added. Only errors that point at the API are reported: a class of the SDK that does not exist, a method, property or constant the class lacks, an argument that is unknown or of the wrong type, the wrong number of arguments, or PHP that does not parse. A block titled `Syntax`, `Constructor`, `Factories`, `Methods` or `Properties` is a signature and is skipped, and a block that cannot run on its own, such as v1 code in a migration guide, takes `notest`. It reports the blocks this branch touched and warns, with the same flags as the other snippet checks. CI does not run it, because it needs its own toolchain, and with `--remind` it only warns when a change touches a PHP example or the pinned SDK version, so run this command locally then. |
| `bun run check:search-text` | Check that the search crawler extracts the text of every page, so search matches what pages say and not only their titles. |
| `bun run check:content` | Warn about the lines this branch added that break a mechanical writing rule from `AGENTS.md`: dashes, American spellings, idioms, Title Case headings, wrapped paragraphs, the old record ID brackets, `IF ... THEN ... END`, bare `//` comments, `Response` titles on SurrealQL results, `root` passwords, `<SurrealistMini>` embeds that render empty, an `<iframe>`, an unknown callout kind, an image with no alt text, a misplaced `<Since>` badge, version tabs with the older version first, a version named in Learn, a link repeated on a short page or in one section of a long one, a `See also` link to a page in the same section or one the body already linked, and a page of 3,000 words or more with no task table before its second `##` or in a `## Common tasks` section. `--all` reads every page, `--base REF` compares with another ref, and `--strict` exits 1 when anything is found. |
| `bun run check:staleness` | List the pages whose content has not changed for 180 days, by section, with the oldest first. `--days N` changes the age, `--limit N` the length of the list and `--exclude PREFIX` leaves a part of `src/content` out. A commit that changes more than 40 pages counts as a sweep and does not date a page, and `--bulk N` changes that number. |
| `bun run build` | Build the site. |
| `bun run preview` | Build the site and serve the build. |

### Generated files

These write files that are committed, so run them and commit the result with the change that needs them.

| Command | When to run it |
| --- | --- |
| `bun run generate:llms` | After a page is added, moved or renamed, or its `description` changes. Writes `public/llms.txt`. |
| `bun run generate:related` | To refresh the related University lessons and blog posts shown at the end of a page. Writes `src/data/related.json`. |
| `bun run generate:labs` | After an entry is merged in awesome-surreal, to list it in Labs. Writes `src/data/labs.json`. |
| `bun run generate:labs-blog` | After blog posts are published, to list them in Labs. Writes `src/data/labs-blog.json`. |
| `bun run generate:cli-help <surreal binary>` | After a SurrealDB release, to record the `--help` output of every command in `src/data/cli-help.txt`, which no page shows. Add `--check` to compare the file with a binary. |
| `bun run generate:cli-history` | After a SurrealDB release is tagged, to update the environment variable and flag history chart. |
| `bun run generate:function-history` | After a SurrealDB release is tagged, to update `src/data/function-history.json`, the built-in functions of each release since 3.0, and of the 2.x releases in a `before` section that `check:functions` ignores. To cross-check it with what a binary reports, run `bun scripts/function-history/runtime.ts <surreal binary>`, which stores the result in `src/data/function-runtime.json`, and `bun scripts/function-history/probe.ts <surreal binary>` to call every name and store the ones the engine cannot run in `src/data/function-probe.json`. |
| `bun run generate:function-page` | After `generate:function-history` changes `src/data/function-history.json`, to rewrite the [functions and constants by version](src/content/reference/server/functions-by-version.mdx) page and `public/function-history/data.json`, which its table reads, from it. It reads only the repository, so CI runs it and fails when the page differs from what it writes. |
| `bun run generate:keyword-history` | After a SurrealDB release is tagged, to update `src/data/keyword-history.json`, the keywords of the parser at every stable release since 2.0.0. It reads a clone at `~/surrealdb` (or `SURREALDB_REPO`) with git only, so fetch its tags first. |
| `bun run generate:surface-history` | After a SurrealDB release is tagged, to update `src/data/route-history.json` and `src/data/rpc-history.json`, the HTTP routes and RPC methods of each release since 3.0. |
| `bun run generate:system-info` | After a SurrealDB release is tagged, to update `public/system-info/data.json` and the [system information](src/content/reference/server/system-information.mdx) page, which list every key that `INFO FOR`, the session parameters and functions, and `EXPLAIN` return. It runs the newest stable release with the `surreal` launcher, which installs it beside your default. `--all` runs every stable release since 2.0.0, and `--version 3.3.0` one release. A key without a sentence in `scripts/system-info/descriptions.ts` stops it. |
| `bun run generate:errors` | After a SurrealDB release is tagged, to update `public/errors/data.json` and the [error kinds and codes](src/content/reference/server/error-reference.mdx) page, which list every error kind, reason and wire code. It reads `surrealdb/types/src/error.rs` at the newest stable tag from a clone at `~/surrealdb` (or `SURREALDB_REPO`), or from GitHub without one. `--all` reads every stable release since 3.0.0. |
| `bun run generate:protocol` | After a SurrealDB release is tagged, to update `public/protocol/data.json` and the [protocol names](src/content/reference/server/protocol-names-by-version.mdx) page, which list each name with the release that added it and the release that removed it. It reads the source of every stable release since 2.0.0 from a clone at `~/surrealdb` (or `SURREALDB_REPO`), with git only, so fetch its tags first. A name that has no sentence in `scripts/protocol/generate.ts` stops the run. |
| `bun run generate:surreal-sync --release X.Y.Z` | After a Surreal Sync release, to update the [Surreal Sync command reference](src/content/reference/surreal-sync/commands.mdx), which lists every command, flag, environment variable and default. It reads the `--help` output of the `surreal-sync` on `PATH`, or of `--binary <path>`, so build or install that release first. `--release` names the release on the page, because a binary can report an older version than its tag. CI does not run it. |
| `bun run check:capabilities` | After a release, or when you edit the [capabilities reference](src/content/reference/server/capabilities.mdx). It fails when the newest stable release accepts an HTTP route or experimental feature name that the reference does not list, or the reference lists one it does not accept. It reads the source from a clone at `~/surrealdb` (or `SURREALDB_REPO`), or from GitHub without one. |

### Diagrams and screenshots

| Command | What it does |
| --- | --- |
| `bun run diagrams:render [name]` | Draw a figure from `scripts/diagrams/figures` as light and dark WebP files. Figures designed by hand are not redrawn. |
| `bun run diagrams:check` | List the figures whose page sections changed since they were drawn. Use `--accept <name>` when a figure still matches. |
| `bun run diagrams:import <name> <light.webp> <dark.webp>` | Add a figure designed by hand, such as a frame exported from Figma. It writes the pair to `src/assets/img/diagrams` with provenance and records the figure in the manifest, so `diagrams:check` still watches the pages that show it. |
| `bun run diagrams:share` | Copy the figures listed in `scripts/diagrams/shared.json` to `public/diagrams`, where SurrealDB University lessons link to them. `diagrams:render` does this as well. |
| `bun run screenshots:check` | List the Studio screenshots whose interface has changed, from a local clone of surrealdb/studio. |
| `bun run screenshots:capture` | Take the scripted Studio screenshots again. |

### Search and deployment

| Command | What it does |
| --- | --- |
| `bun run search:serve` | Serve the search API locally. |
| `bun run search:index` | Index the content into the search database. Needs the search database credentials. |
| `bun run build:cloudflare` | Build the Cloudflare Worker. Vercel serves production, and the Worker serves previews. |
| `bun run test:routes` | Check the route table compiled from `vercel.ts` and `redirects.ts`. |
| `bun run generate:last-modified` | Write `generated/last-modified.json`, the date each page last changed, from the git history. `prebuild` runs it, so run it by hand only to see the dates in `bun run dev`. |

`bun run build` ends with `postbuild`, which indexes the content for search. It skips itself on Vercel previews and in CI. On your own machine, without the search database credentials, it reports an error after the build has finished, and the build output is still complete.

## Before you open a pull request

Run these, and fix what they report:

```bash
bun run qa
bun run qc
bun run check:links
bun run check:doc-tests
bun run check:cli-reference
bun run check:duplicates
bun run check:content
bun run check:search-text
bun run check:sdk-parity
bun run check:latest
bun run check:js-snippets
bun run check:python-snippets
bun run diagrams:check
```

The Go, Rust and PHP snippet checks (`check:go-snippets`, `check:rust-snippets` and `check:php-snippets`) are not in this list. Each needs a toolchain that the other checks do not (Go, Cargo or Docker), so CI does not run them and only warns when a change touches an example on those pages or the SDK version they are checked against. When you see that warning, or change such an example or version yourself, run the matching command locally. They warn and never fail.

When `check:doc-tests` reports an example with no config, run `bun run check:doc-tests --fix` to add one. For every figure that `diagrams:check` lists, either update the figure or accept it, as [Keeping figures accurate](AGENTS.md#keeping-figures-accurate) describes.

## What CI checks

The CI workflow runs on every push, including pushes to a pull request's branch. Merging into `main` needs an approving review, but a failing job does not block the merge, so check that every job has passed before you merge.

| Job | Runs | Fails when | To fix it |
| --- | --- | --- | --- |
| Code Quality | `bun run qau` | Biome finds a formatting or lint error that it cannot fix itself. | Run `bun run qa`, then `bun run qc`, and fix what remains. |
| Build docs | `bun run build` | A page does not build: for example a frontmatter key that `src/utils/schema.ts` does not allow, an `icon` that does not exist, or a component used wrongly. | Run `bun run build` and read the first error. |
| Route table | `bun run test:routes` | A rule in `redirects.ts` or `vercel.ts` compiles to a route that the Worker would serve differently from Vercel. | Run `bun run test:routes`. |
| Content checks | `bun run check:links` | A link points at a page that does not exist, or at an address that redirects: a moved page, a short URL, a trailing slash, a `.html` file, or a folder with no page of its own. Also when a link is relative, an anchor names no heading on its page, a short URL is broken or missing, a pair in `src/utils/product-counterparts.ts` names a page that does not exist, or a section hub's cards drift from its sidebar: a group with no card, a card for a group that does not exist, or a card with no `description` or `picto`. | Link the address the message names. A renamed heading changes its anchor, so update every link to it. A moved page in a product switch pair needs its new path in that file. A new collection under a section needs its `description` and `picto` in `__category.json`, and a hub that lists its groups by `paths` needs the new group added there. |
| Content checks | `bun run check:doc-tests` | A SurrealQL example has no test config, or its config expects a different result from the one its page shows. | Run `bun run check:doc-tests --fix` for a missing config. For a disagreement, run the example and correct whichever of the two is wrong. |
| Content checks | `bun run check:cli-reference` | A `SURREAL_` variable or a flag in the newest stable release is not documented, a row names a variable no release has had and its `<Since>` badge does not name a newer version or `Latest`, a row for a removed variable gives no version, or a documented default differs from the source. Also when an entry in one of the script's lists no longer applies. | Add the row or mention the flag. A variable or flag that is not a setting for users goes in `INTERNAL` or `HIDDEN_FLAGS` in `scripts/check-cli-reference.ts`, with the reason. |
| Content checks | `bun run check:duplicates` | Fails only when the committed `public/llms.txt` differs from the one regenerated from the content. The content rules never fail: they warn, as an annotation on the changed file, when the change adds a page whose prose mostly appears on another page, or copies an example from another page. | Link to the page that already covers it, or merge the two. Leave the warning where the two pages are meant to match, such as the `ALTER` pages for a database and a namespace. |
| Content checks | `bun run check:content`, and `bun run generate:llms` followed by `git diff --exit-code public/llms.txt` | Never: it warns, as an annotation on the changed line, when a line the change adds breaks one of the writing rules that `AGENTS.md` states mechanically. | For `llms.txt`, run `bun run generate:llms` and commit the result. For a content warning, fix the line it names. A rule can bend where a page quotes something, and the person making the change decides. `bun run check:content --all` shows every line in the docs that breaks a rule. |
| Content checks | `bun run generate:system-info` followed by `git diff --exit-code public/system-info src/content/reference/server/system-information.mdx` | The newest stable release returns a key that the committed page and data do not have, or stops returning one they have. | Run `bun run generate:system-info`, write a sentence in `scripts/system-info/descriptions.ts` for a key it reports, and commit the result. |
| Content checks | `bun run generate:errors` followed by `git diff --exit-code public/errors src/content/reference/server/error-reference.mdx` | The newest stable release adds or removes an error kind, reason or wire code that the committed page and data do not have. | Run `bun run generate:errors` and commit the result. |
| Content checks | `bun run check:capabilities` | The newest stable release accepts an HTTP route or experimental feature name that the capabilities reference does not list, or the reference lists one it does not accept. | Add or remove the name in the reference's route names table or its experimental features table. |
| Content checks | `bun run check:sdk-parity` | An SDK lacks a concept page that every SDK has, a gap is not recorded in `scripts/check-sdk-parity.ts`, a recorded gap has been filled, a page uses another spelling of a shared slug, a shared page has a different title or position, or two pages of one SDK share a position. | Write the page, or rename it to the shared slug. Record a gap only with its reason. |
| Content checks | `bun run check:latest` | A change is marked `Latest` on any branch other than `latest-main`, including `main`. | Check the change on the released binary and write the version it shipped in. If it has not shipped, leave it out of this branch and keep it on `latest-main`. |
| Content checks | `bun run check:js-snippets` | Never: it warns, as an annotation on the line in the page, when a TypeScript or JavaScript example on the JavaScript SDK pages that the change touches calls something the SDK does not have, passes an argument of the wrong type or the wrong number of arguments, or imports a name the SDK does not export. | Fix the example to match the SDK. Where a block cannot compile on its own, add `notest` to its info string. When the SDK has a new release, bump `docs-js-sdk` and run `bun run check:js-snippets --all`. |
| Content checks | `bun run check:python-snippets` | Never: it warns, as an annotation on the line in the page, when a Python example on the Python SDK pages that the change touches uses a method, attribute or import the SDK does not have, passes the wrong arguments, or does not parse. | Fix the example to match the SDK. A signature that is not runnable, and a block that cannot run on its own, takes `notest`. When the SDK has a new release, change the pin in `scripts/python-snippets/requirements.txt` and run `bun run check:python-snippets --all`. |
| Content checks | `bun scripts/check-go-snippets.ts --remind`, and the same for Rust and PHP | Never: it warns, as an annotation on the page, when a change touches a Go, Rust or PHP example, or the SDK version that those examples are checked against. It reads only the git diff and runs no checker. | Run `bun run check:go-snippets`, `bun run check:rust-snippets` or `bun run check:php-snippets` locally, as the warning says, and fix what it reports. After a version change, run it with `--all`. |
| Content checks | `bun run check:search-text` | A fixed markdown sample no longer extracts to the expected text, or a page yields no text for the search index. | Fix the text extraction in `search/scripts/crawler.ts`. The message shows what the sample extracted to. |

A push to `main` also starts the **Re-index docs search** workflow, which updates the site's search index from the new content. It can also be started by hand from the Actions tab. The API's docs search updates on its own.

The **Stale pages** workflow runs every Monday, and by hand from the Actions tab. It runs `bun run check:staleness` and shows the pages unchanged for 180 days in the job summary. It reports and never fails.

## Writing documentation

Each folder under `src/content` with a `+Content.ts` file is a collection, and each `.md` or `.mdx` file in it is a page. The frontmatter takes `title`, `description`, `position`, `icon` and `hidden`, and nothing else: the schema in `src/utils/schema.ts` refuses an unknown key. A folder's `__category.json` gives the section its title, position and icon in the sidebar.

- Set `position` on every page you add or move. Positions are whole numbers.
- A page that moves needs a redirect in `redirects.ts` from its old URL.
- The `description` does not appear on the page. It is used for search, for `llms.txt` and for the page's meta description, so the first paragraph of the page has to introduce it.
- Raw HTML is removed when a page renders. Use the components that `AGENTS.md` lists, such as `<YouTube>` for a video.

Adding a collection, the redirect rules, the components and the writing conventions are all described in [`AGENTS.md`](AGENTS.md).

## Tested examples

Every SurrealQL example in the documentation is a test. Each one starts with a `/**[test] ... */` config, which the site does not show, and the language-test runner in the SurrealDB repository reads the pages and runs every example that has one against the engine.

- An example has to run as written on an empty database. Put any setup it needs at the top of the block, under a `-- Setup` line, followed by a blank line.
- A result goes in a fence titled `Output` directly below the example, or on a `//-` line below the statement that returns it. The config states the same result, and `bun run check:doc-tests --fix` writes it from the page for a new example.
- Mark a block `notest` (```` ```surql notest ````) only when it cannot run on its own, such as a template whose values an application supplies.
- A signature such as `math::abs(number) -> number` goes in a ```` ```syntax ```` fence, which is never a test.

[Tested examples](AGENTS.md#tested-examples) in `AGENTS.md` has the full rules.

## Labs

[Labs](https://surrealdb.com/docs/labs) lists projects, articles and videos from SurrealDB and the community. Its entries live in the [awesome-surreal](https://github.com/surrealdb/awesome-surreal) repository, one YAML file per entry, and the same files generate that repository's README. To add an entry, follow its [contribution guide](https://github.com/surrealdb/awesome-surreal/blob/main/CONTRIBUTING.md).

This repository keeps a copy of the entries in `src/data/labs.json`, which `bun run generate:labs` writes from awesome-surreal. Run it after an entry is merged there. Blog posts in Labs come from `src/data/labs-blog.json` instead.

Labs also has an RSS feed at `/docs/labs/feed.xml`, listing the 50 newest entries. It takes the same `?filters=` value as the listing, so `/docs/labs/feed.xml?filters=official,build` lists only official Build-stage entries. Blog posts carry a `<media:content medium="image">` cover (`image_code` from the blog API, written by `generate:labs-blog`); other entries have none.

A lab is Official when its author is `surrealdb` or is named in `src/data/labs-official-authors.json`, a list of employee names that is updated by hand as people join or leave, and Community otherwise. The name has to match the entry's author name exactly. Values in one group (source, stage, format, language, topic) are alternatives, and values from different groups all have to match.

### Railroad diagrams

This repo renders SVG railroad diagrams using the JS library by Tab Atkins ([JS README](https://tabatkins.github.io/railroad-diagrams/README-js.html), [project page](https://tabatkins.github.io/railroad-diagrams/)).

- Component: `RailroadDiagram` from `@surrealdb/ui`
- Wired up as an MDX shortcode in `src/utils/markdown.tsx`, so no import is needed inside content files

Usage in MDX/Markdown content:

```mdx
<RailroadDiagram ast='{
  "type": "Diagram",
  "padding": [10, 20, 10, 20],
  "children": [
    { "type": "Start", "startType": "simple", "label": "statement" },
    {
      "type": "Sequence",
      "children": [
        { "type": "NonTerminal", "text": "ACCESS" },
        { "type": "Choice", "index": 1, "children": [
          { "type": "Terminal", "text": "ON" },
          { "type": "Terminal", "text": "TO" }
        ]},
        { "type": "NonTerminal", "text": "resource" }
      ]
    },
    { "type": "End" }
  ]
}' />
```

The `ast` prop is passed as a JSON string and parsed by the shortcode wrapper before being handed to the underlying `RailroadDiagram` component.

## File structure

```md
src/
    assets/      # Images, including the rendered diagrams
    components/  # React components, with co-located *.module.scss files
    content/     # The pages, one folder per collection
    data/        # Generated data, such as related links and Labs blog posts
    lib/         # Shared API and data helpers, including the search and feedback handlers
    pages/       # Vike routes: +Page.tsx, +data.ts, +config.ts and so on
    utils/       # Markdown pipeline, navigation, schemas and collection helpers
scripts/         # The commands above
search/          # The search schema, crawler and handler
tests/           # The generated doc tests
```
