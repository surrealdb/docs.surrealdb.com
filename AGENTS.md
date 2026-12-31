# SurrealDB Docs

Documentation site for SurrealDB, built with Vike (React 19), Vite, Mantine v9,
`@surrealdb/ui`, and SCSS modules. Content is managed with
vike-content-collection (Zod-validated markdown collections).

## Commands

```bash
bun run dev             # start dev server
bun run qa              # apply code quality formatting
bun run qc              # check code quality
bun run diagrams:check  # list diagrams whose page sections have changed
bun run screenshots:check # list screenshots whose UI has changed in Studio
bun run check:links     # check every internal link and anchor in src/content
bun run check:doc-tests  # check that every SurrealQL example has a test config that matches its page
bun run check:cli-reference # check the environment variables page and command pages against the release
bun run check:duplicates # warn about pages and examples this branch made repeat another page
bun run check:content   # warn about added lines that break a mechanical writing rule
bun run check:staleness # list pages whose content has not changed for 180 days
bun run check:search-text # check that the search crawler extracts every page's text
bun run check:sdk-parity # check that the SDK concept pages share their addresses
bun run check:latest    # fail on a change marked Latest outside the latest-main branch
bun run check:js-snippets # type-check the JavaScript SDK examples against the SDK's types
bun run check:python-snippets # type-check the Python SDK examples against the SDK
bun run check:go-snippets # compile the Go SDK examples against the SDK
bun run check:rust-snippets # type-check the Rust SDK examples against the SDK
bun run check:php-snippets # analyse the PHP SDK examples against the SDK
```

Always run `bun run qa` then `bun run qc` before finishing any task. When the task changed anything under `src/content`, also run `bun run diagrams:check`, and deal with every figure it lists as described under [Keeping figures accurate](#keeping-figures-accurate), and run `bun run check:links`, which CI also runs. It fails on a link to a page that does not exist, on an anchor that names no heading on its page, so a renamed heading needs every link to it updated, and on a link that reaches its page only through a redirect - a moved page, a short URL, a trailing slash, a `.html` file in `public/` or a folder without a page - so a moved page needs the links to it updated too, not just a rule in `redirects.ts`. Write links as full `/docs/...` paths: a relative link fails as well. It also fails when a section hub's cards drift from its sidebar, as described under [Section hubs](#section-hubs). Then run `bun run check:doc-tests`, which CI also runs: it fails when a SurrealQL example has no test config or its config disagrees with the page. See [Tested examples](#tested-examples). Also run `bun run check:content`, which CI runs as a warning: it lists the lines you added that break a mechanical rule in this guide (dashes, American spellings, idioms, Title Case headings, wrapped paragraphs, the old record ID brackets, `IF ... THEN ... END`, bare `//` comments, `Response` titles and `root` passwords), and the component rules (a `<SurrealistMini>` that renders empty, an `<iframe>`, an unknown callout kind, an image with no alt text, a misplaced `<Since>` badge, version tabs with the older version first, and a link repeated on a short page or in one section of a long one, and a `See also` link to a page in the same section), and fixing them is part of the task. CI also fails when `public/llms.txt` differs from the output of `bun run generate:llms`, so run it and commit the result when a page is added, moved or retitled. When the task added, renamed or removed a page under `src/content/reference/<sdk>/concepts`, also run `bun run check:sdk-parity`, which CI also runs: see [Concept pages share their addresses across SDKs](#concept-pages-share-their-addresses-across-sdks).

The [README](README.md) lists every `bun run` command, what CI runs, and what makes each job fail. A change that adds, removes or renames a script in `package.json`, changes a CI workflow, or changes a step a contributor follows also updates the README, in the same change.

## References

- [Mantine](https://mantine.dev/llms.txt): UI
- [Vike](https://vike.dev/llms.txt): Framework
- [Vite](https://vite.dev/llms.txt): Build tool
- [Auth0](https://auth0.com/llms.txt): Authentication
- [vike-content-collection](https://raw.githubusercontent.com/welpie21/vike-content-collection/refs/heads/main/llms-full.txt): Content Collection API

## Code conventions

### SOLID principles

Apply SOLID where it fits:

- **Single Responsibility** - one reason to change per module, component, or function.
- **Open/Closed** - extend through composition and props, not by modifying existing code.
- **Liskov Substitution** - interchangeable components must not break consumers.
- **Interface Segregation** - focused prop interfaces and types; avoid catch-all types.
- **Dependency Inversion** - depend on abstractions (types, interfaces, callbacks).

### UI and components

- Prefer Mantine (`@mantine/core`) and `@surrealdb/ui` before creating new components.
- Use `<Box>` instead of `<div>`. Semantic elements: `<Box component="section|nav|main|footer">`.
- Use `<Anchor>` instead of `<a>`.
- Prefer Mantine styling props (`mt`, `fz`, `gap`, `display`) over custom CSS.
- SCSS modules: `style.module.scss`, kebab-case class names, imported as `import classes from "./style.module.scss"`.
- Inline `style` only for truly dynamic values.
- Shared UI that could benefit other SurrealDB frontends belongs in `@surrealdb/ui`, not here.

### Comments describe the code, not its history

A comment says what the code does and why it needs to, in the present tense.
The history of a change - the audit that found a problem, the date something
broke, what the code did before - belongs in the commit message and the pull
request description, which keep it next to its date. In a comment it starts to
go out of date on the day it merges, and a later reader cannot tell whether the
problem it describes still exists.

| Avoid                                                                                     | Use                                                                                   |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `An audit in November 2026 found 16 dead anchors that had shipped.`                       | `The build does not catch these: a broken link renders, and a broken anchor scrolls nowhere.` |
| `Without this, pages in a hidden folder were listed although no navigation reached them.` | `This keeps a page that no navigation reaches out of the generated lists as well.`     |

Pages follow the same rule. Write the behaviour that stays true, such as
"`--beta` installs the most recent beta, which can be older than the stable
release", not the state of things on the day of writing, such as "no beta of a
later version is published yet".

This guide is the exception. Its dated figures, such as the count of duplicate
links in October 2026, record why a rule exists, and a reader takes them as
history.

### Language

All user-facing text uses **British English** spelling (`-ise`, `-our`, `-re`, `-ogue`).

### Records and fields, not rows and columns

SurrealDB stores **records** in tables, and a record holds **fields**. Those are
the words the docs use, and by a wide margin: in September 2026 the content had
4,037 mentions of "record" against 179 of "row", and 1,673 of "field" against
135 of "column". A row of columns pictures a table of scalars, which is the
wrong shape for a value holding nested objects, arrays, record links and graph
edges.

"Row" and "column" stay where the relational model genuinely is the subject:

- **Row-level security**, which is the established name of the feature.
- The [Postgres wire protocol](src/content/reference/protocols/postgres-protocol.mdx),
  and comparison or migration pages set against a relational database, where
  tabular framing is the point.
- Quoting SQL, or another database's own wording.

### Do not use a type name loosely
### A command name is a command, not a product

`surreal cloud`, `surreal db` and the other commands are lowercase because a shell needs them that way. Written alone, a reader can take one for a product name styled in lowercase, as in "manage instances with surreal cloud", so a command name in the text is always code, and outside the CLI reference its first mention in a page says what it is: "the `surreal cloud` command". That includes link text, where the backticks are as easy to forget as anywhere else: write "[the `surreal cloud` command](…)", not "[surreal cloud](…)".

A page title, a menu label and a card title cannot show code, so a title that is not itself a command describes the task in words, such as "Managing instances from the command line" in place of "Instances with surreal cloud". A page in the CLI reference that documents one command is titled with that command, because its section already says that every title there is a command.

| Avoid | Use |
| --- | --- |
| `You operate instances from Studio or with surreal cloud.` | ``You operate instances from Studio or with the `surreal cloud` command.`` |
| `title: Authenticating surreal cloud` | `title: Signing in from the command line` |
| `See [surreal cloud instances](…).` | `See [Managing instances from the command line](…).` |


`set`, `array`, `object`, `record`, `range`, `duration` and the rest are
SurrealQL types, so a reader takes them literally. Reaching for one as a casual
collective noun states something false about the value.

A group's collected values are an **array**: it keeps insertion order and keeps
duplicates, so two records named `'Alice'` in one group give
`['Alice', 'Alice']`. Calling that a set implies the deduplication a `set`
actually performs. Where the unique values are wanted, `array::group()` is the
function that gives them.

### SurrealDB Cloud is the platform, and Earth runs on it

**SurrealDB Cloud** is the service that runs SurrealDB for customers: the
account, its organisations, members and billing, the console, the
`surreal cloud` command and the hosted MCP server. It runs two kinds of
instance. A **Start or Scale** instance is a dedicated one, in one cloud region
with an instance type and node count the customer chooses. A **SurrealDB Earth**
instance is serverless, on the Cloudflare network, and it is the kind a new
instance gets unless the customer chooses a dedicated region.

So "SurrealDB Cloud" covers both kinds, and a sentence that is only true of one
names it, as "a Start or Scale instance" (or "a dedicated instance") or as "an
Earth instance". The `deployment` tabs follow the same split, with the labels
`SurrealDB Earth`, `Start and Scale` and `Self-hosted`.

| Avoid | Use |
| --- | --- |
| `connects AI tools to your organisations on SurrealDB Cloud and Earth` | `connects AI tools to your SurrealDB Cloud organisations, with their Start, Scale and Earth instances` |
| `On SurrealDB Cloud, the plan you choose decides how many nodes run` (about Start and Scale only) | `On a Start or Scale instance, the plan you choose decides how many nodes run` |

### Say "manual transaction" for `BEGIN` and `COMMIT`

Every statement in SurrealQL already runs in a transaction of its own, and so
does every query that a client sends. So "transaction" alone does not say what
the text means: a reader who sees "wrap the script in a transaction" can take
the script to have none today, and "use a transaction to load faster" cannot be
told apart from the default.

A transaction that the author groups, with `BEGIN` and `COMMIT` or with a
client's transaction handle such as `begin()` in the Rust SDK, is a **manual
transaction**. Write "manual transaction" wherever the text means that, and
"transaction" alone only where it means any transaction, such as the guarantee
that a transaction commits as a whole or rolls back, or the fact that a
transaction covers one instance.

| Avoid                                       | Use                                                |
| ------------------------------------------- | -------------------------------------------------- |
| `Wrap the script in a transaction`          | `Wrap the script in a manual transaction`          |
| `A transaction can include several databases` | `A manual transaction can include several databases` |
| `Send a schema as one transaction`          | `Send a schema as one manual transaction`          |

The exceptions are the statement names (`BEGIN TRANSACTION`, `COMMIT
TRANSACTION`), the shared title `Transactions` of an SDK concept page, which
covers both kinds, and a quotation.

### Plain English for an international audience

Write for an international technical audience. Most readers are proficient in English
as a second language, so prefer plain, literal English to natural-sounding idiom.
Where the choice is between idiomatic English and slightly plainer literal English,
take the literal one.

The test is whether **some word in the phrase still carries the meaning**. `at a
glance` passes: `glance` means what it says, so a reader who knows the word can decode
the phrase. `run up a bill` fails: neither `run` nor `up` suggests accumulating a
debt, so the phrase only works for someone who has already met it as a unit. Write
the second kind out literally.

Phrases where no word carries the meaning:

| Avoid                               | Use                   |
| ----------------------------------- | --------------------- |
| reach for X                         | use X                 |
| earns its keep                      | is worth the cost     |
| worth a look, worth keeping in mind | look at, remember     |
| does the heavy lifting              | does most of the work |
| pulls its weight                    | is worth including    |
| under the hood                      | internally            |
| out of the box                      | by default            |
| in the wild                         | in production         |
| moving parts                        | components            |
| the X story                         | how X works           |

`under the hood` is listed despite being common in technical writing. It is a
metaphor about a car, and `hood` is the American name for the part British English
calls a bonnet, so it asks a reader to know both the idiom and a dialect these docs
do not otherwise use.

A second kind of phrase is decodable but says something untrue. `stays cheap` is
about money, and the subject is usually time or work, so write `stays fast` or
`costs little` and mean it. The same goes for `expensive` where the cost is
milliseconds rather than currency.

**Ordinary phrasal verbs are fine.** `sign in`, `set up`, `roll back`, `fall back`,
`look up` and `back up` are the plainest way to say those things, and several are
terms of art with definitions elsewhere in the docs. The rule is about phrases whose
meaning has to be memorised, not about verbs that take a particle.

Two rules the tables cannot express:

- **Do not use a physical-action verb metaphorically.** Write "use X when…", not "reach for X when…".
- **Do not give software wants or beliefs.** Write "a query uses a capability", "the API takes the month first" and "read security before an application that holds user data goes live", not "a query wants to use", "the API wants" or "anything that holds user data wants security". Technical verbs such as `rejects` and `expects` are fine, because they describe what the software checks.
- **Do not trade one tic for another.** `worth X-ing` is what tends to appear once bare imperatives are removed, turning "Look at the values" into "The values are worth a look". Both are avoidable: "The values here are strings, a number, an array and a date."

None of this asks for formal or robotic prose. Ordinary, concise English with
concrete verbs and explicit relationships is the target, and writing that reads like
a translated manual is a worse result than the idiom it replaced. Quoted material and
error text stay as they are.

### Dashes

Use the standard hyphen (`-`) everywhere. Em dashes (`—`) and en dashes (`–`) do
not appear in this repo, in prose, headings, tables, code comments or these guides.

| Use                           | Instead of                   |
| ----------------------------- | ---------------------------- |
| `a spaced hyphen - like this` | `an em dash — like this`     |
| `2-3 minutes`, `pages 10-12`  | `2–3 minutes`, `pages 10–12` |

A parenthetical takes a hyphen with a space on each side, so the words either
side stay separate. A numeric range takes a tight hyphen with no spaces.
Where a sentence leans on the dash for its rhythm, a comma or a full stop
usually reads better than either, and a colon does where a list follows.

### Colons

A colon inside a sentence introduces a list, a quotation, code, or a
definition of the words just before it. Anything else that follows a colon,
such as an example, a reason or a contrast, leaves the reader to work out how
the two halves relate, so write the relationship out with a word that names
it: `such as` or `for example`, `because`, or `but`.

| Avoid | Use |
| ----- | --- |
| `Memory is about connected things: a user reported a ticket, and the ticket concerns a product.` | `Memory is about connected things, such as a user who reported a ticket about a product.` |
| `This needs a dedicated worker: synchronous OPFS access only works there.` | `This needs a dedicated worker, because synchronous OPFS access only works there.` |
| `Graph edges are one option: SurrealDB can also connect records with record links.` | `Graph edges are one option, and record links are another.` |

A definition stays: "A record link is a pointer from one record to another:
any field that holds a record ID" says what the words before the colon mean.
So does a short label before a list or a code block, as described under
**What stays**.

### Line breaks in content

**Never hard-wrap a paragraph.** The markdown renderer preserves single newlines as
line breaks, so a wrapped source line becomes a visible break mid-sentence and can
split a link across two lines. Write each paragraph, list item and callout body as one
line and leave wrapping to the viewport.

Newlines separate blocks, not lines within a block. Line structure is only meaningful
where it is part of the syntax - fenced code, `<Synopsis>` bodies (one usage line per
line), multi-line JSX attributes, tables and frontmatter.

### Headings and subheaders

Use **sentence case** for multi-word headings (`##`, `###`, `####`). Do not use
Title Case on every main word.

| Pattern        | Rule                                                                | Examples                                                              |
| -------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Single word    | Capitalise the word                                                 | `## Syntax`, `#### Parameters`, `#### Returns`                        |
| Multiple words | Capitalise the **first word only**; lowercase the rest              | `## Type parameters`, `### Complete examples`, `### Default response` |
| Numbered lists | Same as multiple words - capitalise the first word after the number | `### 3. Don't reuse transactions`, `## 1. Install the SDK`            |

**Keep capitalised** where they are names, not prose:

- Acronyms and protocols: `API`, `HTTP`, `JSON`, `UUID`, `SQL`
- Product and language names: `SurrealDB`, `SurrealQL`, `JavaScript`
- SDK types and identifiers: `RecordId`, `DateTime`, `ApiPromise`
- SurrealQL keywords when cited literally: `INSERT`, `CREATE`, `LIVE SELECT`

**Avoid** AI-style Title Case in subheaders:

- ~~`### Custom Functions`~~ → `### Custom functions`
- ~~`### Basic API Calls`~~ → `### Basic API calls`
- ~~`### Type-Safe Record IDs`~~ → `### Type-safe record IDs`

Hyphenated compounds follow sentence case on the second part unless it is a proper
name: `Full-text search`, `Type-safe queries`, `Half-open ranges`.

Code-block `title="…"` labels on fenced blocks should follow the same rules when
they describe the example (e.g. `title="Method syntax"`, not `title="Method Syntax"`).

## Documentation voice

The docs site mixes reference material, SDK guides, tutorials, and operational
content. The voice is consistent across them:

**Tone.** Neutral and instructional. State what something does, when to use it,
and what to watch out for. Explain rationale where it helps (security trade-offs,
precision loss, scope rules) without editorialising or selling.

**Structure.** Lead with purpose: one or two sentences on what the page covers
and who it is for. Reference pages put syntax or API surface near the top, then
work through examples. Guides and quickstarts use prerequisites, numbered steps,
and expected output. Troubleshooting pages follow symptom → cause → resolution.

That opening sentence is the only orientation a reader gets, because the
frontmatter `description` is **not rendered on the page**. It feeds
`<meta name="description">`, the search index and `llms.txt`, all of which want
dense front-loaded terms, and it was displayed as a subtitle between April and
September 2026. Rendering it gave every page two openers, and on an eighth of
them the description restated the first `##` sitting directly beneath it. So
write the description for a search result and an index, and write the first
paragraph for the reader - a page that dives straight into its first `##` now
has nothing to orient anyone. `bun run generate:llms` regenerates the index
after a description changes.

**Prose style.** Short paragraphs, mostly declarative sentences. Define terms on
first use. Prefer concrete claims ("datetimes drop from nanoseconds to
milliseconds") over vague importance ("crucial for modern workflows"). Use
tables when comparing options (codecs, deployment modes, auth methods). Link to
related pages inline rather than duplicating full explanations.

**Link once.** Link a term or a page at its first mention in a page's prose,
and not again in the same section. A reader who followed the link, or chose not
to, gains nothing from a second one, and a paragraph that repeats a link reads
as a row of buttons. In October 2026, 88 of 1,128 pages linked the same target
twice or more within one section of prose, 131 times in all.

This is Wikipedia's rule against duplicate links, with one difference. A
Wikipedia reader mostly starts at the top of an article, and ours often do not:
a search result, the sidebar or an `#anchor` link puts a reader in the middle
of a page. So a long page, around the 1,700 words of the 90th percentile and
more, may link a term again at its first mention in a later `##` section that a
reader could reach directly. A short page links it once.

Tables and lists are exempt, because a reader scans them rather than reading
them in order: a reference table can link every row, and a "See also" list
links what it lists. Headings never hold a link. The renderer already makes
each heading a link to its own anchor, so a link inside one is a link inside a
link, which three headings had in October 2026.

**Examples.** Runnable code with realistic data. SurrealQL reference pages often
include inline test assertions and response blocks. SDK pages show imports,
configuration, and the trade-off when an option changes behaviour. Tutorials
include verification steps so readers can confirm the setup worked. A
`DEFINE FUNCTION` example carries an explicit `-> type` return annotation
matching the value the body actually produces, except where the example
demonstrates that the annotation is optional or the function exists only for
its side effects.

**Example credentials.** A password in an example should look like a password.
Using `root` for both the username and the password suggests the value has
something to do with being a root user, and makes the two hard to tell apart in
a command line or a connection string. The default is `secret`; where an example
needs a second one, or a more realistic one, anything obviously a password works
(`hunter123`, `strongPassword`). The username itself stays `root` where that is
the user being signed in as. This one drifts back easily, so check the
surrounding examples rather than copying whichever is nearest.

**Names that read as something else.** Read every new identifier the way a
reader skims it, with its punctuation turned into the letter it looks like, and
rename it if the result is a rude word. A `$` reads as an S, so `LET $hits = ...`
reads at a glance as "shits"; `$results` says the same thing without the
problem. The same check applies to record IDs, table and field names, and
anything else a reader sees in code, where `0` can pass for O and `1` or `|`
for l. The test is a casual glance, not a strained reading: `$example` does not
become anything, so it stays.

**Example ordering.** SurrealQL often has several equivalents of the
same operation, and readers - agents included, since the docs are served raw
through the `.md` endpoints and `llms.txt` - take the first example shown as
the recommendation. Where a page presents two equivalent forms, lead with the
one whose meaning is fully visible in the snippet itself, breaking ties by
token count and then by similarity to mainstream languages. In practice:
literal unions (`TYPE 'draft' | 'published'`) before `ASSERT $value IN [...]`,
method syntax (`$value.len()`) before qualified paths in incidental examples,
`.map()`/`.filter()` chains before `FOR` loops for pure transformations,
inline closures before closures bound to a parameter first, and object forms
(`CONTENT {...}`, `INSERT INTO ... [{...}]`) before `SET` clauses. The other
form stays, with a one-line note on when to prefer it. Carve-outs: a page
documenting a construct keeps that construct first, migration pages stay
chronological, version-gated syntax keeps its `<Since>` marker, and statement
choice (`CREATE`/`INSERT`/`UPSERT`) is never swapped - those differ on
existing records.

**One form through a run of examples.** Where an example builds on the one before it, adding a clause or a query to the same data, it writes the same thing the same way. A guide that creates its records with `CREATE ... SET` and then loads the next batch with `INSERT INTO ... VALUES` gives the reader a second syntax to learn that the step is not about, and no sentence explains why it changed. Keep the form the run started with, and when a later step does need another form, such as `CONTENT` for a value held in a parameter, say in a sentence why. Examples that stand on their own, such as two unrelated events on one page, can each use whichever form suits them.

**Section order.** Within a page, order sections from the most common task to
the most specialised, so a reader who stops early has read what they are most
likely to need. The opening paragraph, `Requirements` and syntax stay at the
top, and `See also` or related-pages lists stay at the end.

A page that does not teach a concept, such as a hub, an index or an overview,
has no difficulty to climb, so its sections go in order of how directly they
answer the page's own question. The test for each heading is whether "this is
part of <the page's title>" is true. A section for which it is false is about
a different subject, such as the other products on a section hub: it goes last,
under `## Related sections` on a hub, and under `## See also` on any other
page. The same test catches an off-topic section in the middle of a guide or
reference page, such as a "Coming from X" note ahead of the sections every
reader needs. A section that gives the route for a reader with a task, such as
where to start, is the page's task menu and stays directly under the opening
paragraph. A decision at the end that recaps the sections above it, such as a
table of when to use each mode, depends on them and stays after them. A choice
between this page's route and another one, such as "When to use MCP or the SDK
instead", is about a different subject and goes last.

**Cards come after the text.** A reader who reaches a grid of cards tends to take it as the end of the page and stops reading. So a card set that serves as the page's menu goes last, under a heading of its own where the text above it has headings, and a closing sentence or note goes above it. This takes priority over the order given above for a task menu and for related sections: a short route that has to stay near the top is a list or a table. Cards that are the content of their own section, such as the `Getting started` and `Learn` groups on an SDK hub, can stay there, with the written sections above the card sections and only `Contributing` and `Sources` below them. Cards that belong to a numbered step stay in the step.

**Next steps.** A `## Next steps` section is for a different task that follows from the page: install, then connect, then sign in. A list of related reading is `## See also`, and a list of the page's own children is the task menu under the opening paragraph. A concept page needs neither at its foot, because Previous and Next and the sidebar already lead on, and a link the body already made is not repeated.

**See also.** A `## See also` list closes a page and names pages the body has not linked. It never repeats a link the body already made, so a page whose closing list would only repeat its body has none. `See also` is the one heading for such a list: `Learn more`, `Related pages`, `Related reading` and `Resources` are the same thing under other names. A `Sources` list is attribution and stays.

In Learn, Integrate and Operate, a `## See also` list never links a page in the same section, meaning the same collection, such as `learn/security` with its `authentication` and `authorization` folders. The sidebar holds that collection's group open and Previous and Next lead through it, so such a link points at a page the reader reaches anyway. What a See also is for is the page in another part of the docs, such as the reference for a clause that a guide has explained. When removing the same-section links leaves none, the page has no See also. `bun run check:content` warns about each such link.

Recency breaks ties, not rules. Among sections of similar difficulty, a newer
feature - one carrying a recent `<Since>` - goes lower, because fewer readers
are on a version that has it. A new feature that is now the recommended way to
do something goes where the recommendation belongs instead, usually first; see
**Example ordering**.

Sections that depend on each other move together. A section depends on the one
before it when it reuses that section's example data, extends the same
statement, or refers back to it ("the query above", "this field"). Such a run
sorts by its first section and keeps its internal order. A warning or limit
stays beside the section it qualifies, however far down that section sits.

Reordering breaks no links, because anchors come from heading text, but check
each moved section for references to content that is no longer above it.

**Learn describes the latest release only.** A page under `learn/` teaches
the current version and names no other. It has no `<Since>` badge, no "From
SurrealDB 4.0, …" or "Before 4.0, …" sentence, no "(3.1+)" in a heading or a
table cell, no version tab group and no workaround for an older release. A
reader on an older version finds that in Reference, and a reader moving between
versions finds it in the upgrade guide. A page that needs a minimum release states it once as
a prerequisite ("SurrealDB 4.0 or later").

When a mention of another version turns up in Learn, the fact moves before the
words leave:

1. Find the Reference page that documents the feature: the statement, clause,
   function, flag or protocol page. If it already gives the version, in a
   `<Since>` badge, a sentence or a note, delete the mention from Learn.
2. If it does not, write the fact there first, in the form this guide gives for
   Reference: a badge under the heading for a feature or section, a plain
   sentence for part of a section, and a `> [!NOTE]` that starts "Before
   SurrealDB X.Y, …" for old behaviour that a reader on that release still sees.
   Check the version against the engine tags (`git tag --contains` in
   `~/surrealdb`) or a release binary, and run the example if it changed.
3. If the change is a migration, such as a rename, a removed feature or a rule
   that now rejects what used to work, it belongs in the
   [3.x to 4.x upgrade guide](src/content/operate/backups-and-upgrades/3x-to-4x.mdx), where
   it is chronological by design. Reference links to it.
4. Then edit the Learn sentence so that it states the current behaviour alone.
   Remove the sentence, not just its version: "A `CANCEL` inside an `IF` rolled
   nothing back" is history, and "`CANCEL` is only allowed as a top-level
   statement" is the rule.

A figure that draws both versions, such as a chart of the old and new curve,
moves to the Reference page that carries the comparison, and one that draws only
the current behaviour stays in Learn. Where a heading carries a version, its
anchor changes when the version leaves, so run `bun run check:links`.

A change documented before its release follows the next rule instead: Learn
describes it with no marker, and the `Latest` marker goes on the Reference page.
A sentence that says what a setting or default is today is not a version
mention. "SurrealKV is the recommended engine" stays, and "RocksDB was the
recommended engine before 4.0" goes.

**State what a version has, not what a release did.** Outside Learn, where a
page does name another version, it describes the reader's situation rather than
the event: "For a database stored on RocksDB by a release before SurrealDB 4.0,
see …" and "These variables apply to SurrealDB 3.x and earlier, which have a
RocksDB engine", not "RocksDB was removed in SurrealDB 4.0" or "SurrealDB 4.0
removed SurrealML". The reader arrives with a version and a datastore, and the
sentence should tell them whether it applies to them. In December 2026, 21 such
sentences in 17 files described the removal instead. The upgrade guides, release
notes and the generated version history pages are chronological by design and
keep their event wording.

**Version markers.** `<Since v="…" />` renders as a badge, and a badge reads as
a label for the block it heads. It goes in one of three places only: on its own
line directly under the heading of the section it dates, directly under the
frontmatter when the whole page is new, or in a table cell, as in the
environment variable tables. In October 2026, 34 badges sat mid-section or at
the end of a sentence, where a reader cannot tell what they date.

Where only part of a section is new, write the version into the sentence
instead: "From SurrealDB 3.3, sort fields do not need to appear in the `SELECT`
list." Where a sentence already gives the version ("From 3.3.0 a server started
on it…", "…are new in SurrealDB 3.1"), it needs no badge as well. An inline
mention such as "[`.expect()`](…) (from SurrealDB 3.1)" takes the same plain
form, never a badge in brackets.

**Changes that are not released yet.** A change documented before its release is
marked `Latest` instead of a guessed version, because which release a change
reaches is known only when that release is out: a patch release is built from a
`releases/x.y` branch and holds the fixes backported there, not everything on
`main`. The marker is `<Since v="Latest" />`, which renders as "Unreleased", or
the words "From SurrealDB Latest" and "Before Latest" in a sentence, and it
belongs on the long-running `latest-main` branch only. `bun run check:latest`
fails on any other branch and lists the markers on that one, and `--list`
prints them anywhere. After a release, run each marked change on the released
binary, then replace `Latest` with the version it shipped in and send those
changes in a pull request of their own. A change that did not ship keeps its
marker.

**Version tabs.** Version tabs belong in Reference and in the upgrade guides,
never in Learn: see **Learn describes the latest release only**. Where
`<Tabs>` holds one tab per version, the newest version
comes first, because the first tab is the one shown and the newest release is
what a reader downloads. "SurrealDB 3.1 and later" goes before "Before
SurrealDB 3.1". In October 2026, 11 of 46 version tab groups put the older
version first. Tabs that share a `syncKey` switch together by label, so reorder
every group with that key at once, and check for prose that refers to a tab by
position ("the first tab").

Where content differs between major versions, the group uses
`syncKey="surrealdb-version"` and the labels `SurrealDB 4.x` and `SurrealDB 3.x`,
exactly as written in `MAJOR_VERSIONS` (`src/utils/major-version.ts`). The
version menu in the header selects those labels in every such group on the page
and on later pages, so a group with any other spelling ignores it. A difference
inside one major version is a `<Since>` badge or a sentence, not a tab. The badge
shows to every reader, whichever version they selected, because it records when
a feature was added.

**Spelled-out defaults.** A clause that only restates the default belongs on the
page teaching that clause, and nowhere else. `DEFINE INDEX … HNSW DIMENSION 4
DIST COSINE` and `DEFINE INDEX … HNSW DIMENSION 4 DIST COSINE TYPE F32 EFC 150
M 12 M0 24` build the same index: `INFO FOR TABLE` renders the second for both,
because those four clauses are what the first one already means. Writing them
out triples the statement and tells a reader that a vector index needs six
decisions before it will work.

The page that documents the clause is the exception, and needs the long form to
have anything to explain. It earns it by saying so - naming which clauses are
defaults, and showing the short form beside the long one - so the reader leaves
knowing the difference rather than copying whichever they saw first. Everywhere
else, write the shortest statement that produces the behaviour the page is
about.

**`IF` blocks.** Always write a conditional as `IF @condition { … }`, with any
`ELSE IF` and `ELSE` taking blocks of their own. The older
`IF @condition THEN @expression ELSE @expression END` form still parses, but it
is kept for compatibility rather than recommended, and no example should teach
it. Its branch holds a single expression rather than a block, so a branch cannot
take a `LET`, a `THROW`, a `BREAK`, a `CONTINUE`, or two statements separated by
`;`. Adding a second statement reports
`Parse error: Unexpected token 'CREATE', expected if to end`, which points at
the wrong token and names a construct the reader never wrote. The form also
persists: a `DEFINE FUNCTION`, `DEFINE FIELD` or `DEFINE EVENT` keeps a body in
the schema, and the stored form is never normalised, so `INFO FOR DB` and
`surreal db export` both emit `THEN … END` again and `surreal db import` has to parse
it back. That round trip is what keeps the parse path in the server, so treat
the syntax as permanent and simply never teach it.

The word `THEN` is unrelated and correct in `DEFINE EVENT … THEN`,
`DEFINE API … THEN` and `REFERENCE ON DELETE THEN`, where it is the only syntax.
Leave those, and leave historical `THEN … END` in release notes and migration
pages, which stay chronological.

**Escaping parts of a record ID.** Write a table name or record key that needs
escaping between backticks: ``user:`john-doe` ``. SurrealDB has displayed
escaped parts this way since 2.6.0, so the example matches the output a reader
sees, and a backtick is on every keyboard. The `⟨ ⟩` brackets from 2.5 and earlier still
parse, for compatibility, but an example that uses them teaches a form
SurrealDB no longer prints, and leaves the reader with two spellings of one
record ID. Keep `⟨ ⟩` only where the subject is 2.x or the compatibility
itself, as on the record IDs page and in migration guides. This one arrives
from outside as well as from habit: a PR's own release note used
`user:⟨john-doe⟩` in October 2026, so check wording copied from a PR or an
issue before it reaches a page.

**`RETURN` in examples.** Bare expressions are valid statements that yield the
same value, so a snippet that is a single expression drops the leading
`RETURN`: the bare form is the fragment a reader can paste into a `SELECT`
projection, a `WHERE` or an `ASSERT`, while the `RETURN` form is a statement
that fits none of those slots. Keep `RETURN` where it carries information: on
the final line of a multi-statement example to mark which statement produced
the displayed output, for early return and transaction return values (control
flow), and on the page documenting `RETURN` itself. Prose that only narrates
the keyword ("shows this function used in a `RETURN` statement") is trimmed
along with it.

**Showing output.** An example's result goes in its own fence directly below the
code, titled `Output`:

```surql
math::sum([ 26.164, 13.746189, 23, 16.4, 41.42 ]);
```

```surql title="Output"
120.730189f
```

The renderer joins an adjacent pair into one block with a divider, so the pair
costs about two lines more than a trailing comment while staying unambiguous.
Nothing to write for that: `wrapOutputPairs` inserts the `<CodeWithOutput>`
wrapper while parsing, and the raw `.md` endpoints keep both fences so an agent
can tell which half is runnable.

`Output` is the plain label, and `Response` is kept only on the HTTP and RPC
pages, where it is the counterpart of a `Request` block. Anything with the word
`output` in it pairs and renders in full, so use a qualifier whenever the
value shown is not exactly what every run gives:

- `Example output` when the shape is fixed but incidental values differ on each
  run: a generated record id, a datetime, a UUID, a request id or a timing.
- `Possible output` when the result itself is random: a random number, how many
  records come back, an order that depends on generated ids, or a timeout that
  may or may not fire.
- `Expected output` for a value a test asserts, `Error output` for a failure,
  or a condition spelled out as in `title="Output when $transfer_amount set to 150"`.

Where the block's own setup makes the value the same on every run, use plain
`Output`, even for a datetime or a record id the setup writes out.
`Response` and `Result` only pair at the start of a title, because a code block
titled for what it does with a response (`Handle Individual Responses`,
`Map results onto a dataclass`) would otherwise be joined to the example above
it as though it were its output.

The language names the format of the bytes, so `surql` for SurrealQL value
notation, `json` for HTTP JSON, `text` or `bash` for terminal output.

Where several statements in one block each have a result, the result stays a
comment, marked `//-` so it is not read as commentary:

```surql
array::all([ 1, 2, 3, NONE, 'SurrealDB', 5 ]);
//- false

["all", "clear"].all();
//- true
```

`//-` refers to the statement directly above it, always, and a `--` label
describes the statement directly below it. That is what makes either signal
decodable on its own: position and marker say the same thing, so a reader or an
agent that goes by one of them lands in the same place. A result above its
statement, or a label below it, breaks that.

Everything after `//-` is the value, verbatim, and nothing else - no `Returns`,
no trailing note, no parenthetical. The marker already says the line is a
result, so `Returns` is always redundant, and a note riding along behind the
value leaves the value unextractable: a reader cannot take the rest of the line,
and no delimiter helps, because a value can itself end in `)`. Put the remark on
a `--` label above the statement, where it has room:

```surql
-- Not inside an array, unlike a SELECT
CREATE ONLY cat:one;
//- { id: cat:one }
```

Because `//-` asserts that the statement returned this, a value a rerun would
not reproduce needs the label above to say so - the inline counterpart of the
`Possible output` and `Example output` fence titles:

```surql
-- Possible output, since the timeout may or may not be exceeded
sequence::nextval('mySeq3');
//- 'The query was not executed because it exceeded the timeout'
```

Reserve that for when the varying thing *is* the value: a random datetime, a
live query id, a timeout that may or may not fire. A generated record id sitting
inside a returned record is incidental - the reader sees the same shape with a
different suffix - and caveating those would put a note on most examples in the
docs while telling the reader nothing they cannot see.

SurrealQL takes `--`, `//` and `#` as line comments, all equivalent to the
parser, and the docs spend two of them: **`--` for prose, `//-` for a result.**
Reserve `//-` for a value the server returned or an error it raised; prose about
the statement, a numbered step, or commented-out alternative code stays on `--`.
A bare `//` therefore means something was missed, which makes the convention
auditable with a single grep.

Three reasons the two roles take different tokens rather than `--` and `-->`:

- `--` is a **prefix** of `-->`, so any matcher has to test the longer form
  first, and getting that ordering wrong fails in the worse direction - a prose
  detector keyed on `^--` swallows results and reads them as commentary. `--`
  and `//-` differ at the first character, so no ordering is involved.
- A `>` is **entity-encoded in the rendered page**. A marker containing one
  appears as `--&gt;` in the HTML a reader sees, so grepping the rendered page
  for it silently finds nothing - the same trap this guide documents for
  `" />`. `//-` escapes to nothing, so one string matches in the source, in the
  raw `.md` and in the rendered HTML alike, and a check written once holds on
  all three surfaces.
- `-->` is already SurrealDB's own parse-error location pointer (` --> [3:12]`),
  which appears inside error output on about ten pages. A marker that collides
  with something the server prints is ambiguous exactly where output is being
  quoted.

Three places keep `//` and must not be swept onto `--`: the exact strings
`// highlight-next-line`, `// highlight-start` and `// highlight-end`, which the
viewer's highlighter matches literally; comments inside an embedded JavaScript
`function() { … }` body, where `--` is a syntax error; and the
[Comments](src/content/reference/query-language/language-primitives/comments.mdx)
page, whose subject is the three forms themselves. Where a comment states an outcome without
showing a value ("2: Statement will fail because the value for email was not
valid"), it is narration and stays on `--`.

A single result at the end of a block is a fence, not a comment, and the
dividing line is attribution. With one statement there is nothing a fence can
attribute wrongly, so it costs no clarity and gains two things: its copy button
yields the query alone, where an inline `//-` would ride along as a comment
holding a value that drifts, and `title="Output"` needs no legend in the raw
`.md` a per-page fetch returns, where `//-` relies on the agent inferring it.
With several statements each returning something, no fence can say which value
came from which statement without restating them, so the marker is the only form
that keeps the pairing - and it keeps the block paste-and-run, with its expected
values alongside for an agent to diff against.

On a block that sets up its data first, the fence labels the **last** statement,
the same convention `RETURN` follows: three `CREATE`s and then the `SELECT`
whose result is shown is one fence pair, not four.

**Self-contained examples.** A SurrealQL example runs exactly as written on a
fresh database, for a reader who pastes it from the site and for one who reads
the raw MDX. When it uses a table, records, an index, a type or a parameter
that an earlier block on the page creates, copy those statements into the top
of the block rather than relying on the reader having run the earlier one.
Copy only what the block uses. Where nothing on the page creates it, write the
smallest setup that makes the query return something meaningful: usually two
or three `CREATE` statements with the fields the query reads.

Put the setup under a label line and end it with a blank line:

```surql
-- Setup from the example above
CREATE person:tobie SET name = 'Tobie', age = 30;
CREATE person:jaime SET name = 'Jaime', age = 25;

SELECT name FROM person WHERE age > 28;
```

The site collapses everything from the label to the first blank line under a
"setup lines" toggle, so the reader sees the query first, while the copy button,
the raw MDX and the `.md` endpoints keep the whole block. The label is one of
`-- Setup`, `-- Setup from the example above` (or `examples`, or `below`), or
`-- Setup:` followed by a note such as the page the data comes from. Any other
comment that starts with the word, such as `-- Setup accounts` inside a
transaction the page is teaching, stays visible, so use one of those forms only
for setup a reader can skip. Statements after the blank line are the example,
and the stated results follow the usual rules: an `Output` fence is the last
statement's value, a `//-` line the value of the statement above it, and a
`/** [test] */` config lists one result per statement, setup included.

Mark a block `notest` (```` ```surql notest ````) only when it cannot run on its
own: a template whose parameters an SDK, an HTTP request or the application
supplies, old syntax shown on purpose, or a statement that needs a signed-in
session, credentials or a dataset. `notest` does not show on the page. It is
never a way to skip an example that is wrong for the current release.

**Long lines in code.** A code block shows about 70 characters on a
1440-pixel laptop screen, about 98 on a 1920-pixel monitor and about 36 on a
phone, and scrolls sideways past that. Write for 70. A longer line is not wrong
in itself. The question is whether a reader can tell what the hidden part says
without scrolling to it.

- **Leave it** when the hidden part is predictable: the last words of an error
  whose meaning is already clear (`…results in an arithmetic overflow`), more of
  a pattern that has already started, or a length that is the point of the
  example, such as an array of a thousand items.
- **Make it visible** when the hidden part is what the example is there to
  show: the last value of a sort order, the result a function returns, or the
  one field that differs. In November 2026 the mixed-type sort on the dates and
  times page put the interval, which most readers had never seen sorted, at
  character 85 of its output.

To make it visible, use the first of these that works:

1. **Lay a value out over several lines.** SurrealQL ignores whitespace between
   tokens, so an array or object in an `Output` fence can put one element per
   line, indented with a tab, and it still reads back as the same value.
2. **Lay the statement out over several lines**, with each argument or each
   element on its own line, for the same reason. The one place a line break
   changes the meaning is next to the `..` of a record range: before it, the
   query returns `NONE` instead of the records, and after it, the query does
   not parse. Break inside the bounds instead.
3. **Shorten the example**: fewer elements, shorter strings, shorter names,
   provided it still shows the point.

A `//-` result stays on one line, because everything after the marker is the
value. When one would hide what matters, move the result to an `Output` fence
(possible when it belongs to the last statement), or shorten the input that the
value or the error repeats back.

Never mark a continued line with `\` or any other character. SurrealQL does not
read it, so a copied example fails to run, and the `.md` endpoints serve it to
agents as part of the value. The site does not wrap long lines either, because
wrapping would turn a long array that shows its own length into a wall of
lines, so the choice is made for each example instead.

**Callouts.** Use `> [!NOTE]`, `> [!WARNING]`, and `> [!IMPORTANT]` for
exceptions, security caveats, and breaking or easy-to-miss details.

A callout comes before the text or table that relies on it, so that a reader has
the caveat in mind while reading. One that follows a passage making the same
point reads as an afterthought: move it above that passage, or delete it where it
adds nothing. A point can be made once in a callout and once elsewhere, such as
in a table cell, with the callout first.

**Page length.** The median page is around 480 words and the 90th percentile
around 1,700. Those are the working range, not a rule: what matters is that the
length follows from the page's job.

The failure to watch for is at the short end, because it is the one that looks
harmless. A page under about 200 words that carries no example of its own is
usually a heading that escaped its parent, and it costs more than it looks:
another sidebar row, another entry in `llms.txt`, another click, and a search
result that answers nothing. Fold it into the page above it.

There were **42** of these in September 2026, about 4% of the documentation
tree. An earlier draft of this section said 259, which was the count of pages
under 200 words with the no-example condition dropped - 289 by the same
measure today. The figure travelled: it was quoted back into planning as the
size of the prize, which made folding look like the largest lever available
when it is one of the smaller ones.

Fewer of the 42 are foldable than the number suggests, and the exceptions are
worth knowing before a sweep. A section `index.mdx` is a landing page, not a
stray. The five hub pages in the root `index` collection are hardcoded as
top-nav hrefs in `nav.ts`, so folding one puts the label back to naming a page
that does not exist. A folder's only `overview.mdx` is its landing page under
another name. And a short page can be a deliberate peer in a set: `cloud` is one of
the ways to run SurrealDB, listed beside `docker` and `in-memory`, so folding
it removes an option from a comparison. What is left
after those is roughly a third of the flagged pages.

Length on its own is not a reason to split. A reference index - every
environment variable, every function in a family, every method on a client - is
one page on purpose: a reader scanning it can search within it, and an agent
fetches it once. Splitting it means guessing which of five pages holds
`SURREAL_HTTP_MAX_SQL_BODY_SIZE`. Split when a page has stopped being about one
thing, not when it passes a word count.

**Long pages carry a task menu.** A page of 3,000 words or more of prose gets a short table that maps the tasks readers arrive with to the sections that answer them: one row for each task, with the task in the reader's words, the form or clause that does it, and a link to its section. Write the rows from the questions readers ask, not from the headings in order, because the page aside already lists the headings. Where the menu goes depends on what a reader came to do. On most pages it goes directly under the opening paragraph, before the first `##`, as on the `RELATE` page, because a reader who arrives with a task wants the route to it first. On a page that opens with an index to scan for a name, such as a list of functions or operators, the reader who knows the name should reach it at once, and one who has scrolled past the index is browsing, so the menu goes in a `## Common tasks` section directly after the index. A first section that is itself the menu, or an opening table of the page's own options as on the environment variables page, counts. Simulated readers lost the `DEFINE FIELD`, `RELATE` and HTTP protocol pages across four to six unrelated questions each, and found the section by name once they had been pointed at it. A page over 6,000 words also needs a reason to stay one page: a reference index that readers search within is one, a page that has stopped being about one thing is not. `bun run check:content` warns when a page that a change touches is over 3,000 words and has no task table before its second `##` or in a `## Common tasks` section.

**A page stands on its own.** A page that adapts a blog post or another page explains the ideas itself, and does not narrate its source ("the post then shows", "the beginner guide compares"). A reader should not need to know the source exists. Where the original wording is worth keeping, quote it in a blockquote and name the source once near the top of the page and link it in the sentence that introduces the quote, as Wikipedia does, with no separate line of attribution below the quote ("a post on the SurrealDB blog explains it like this").

**Do not narrate how the docs are made.** A page talks about its subject and the reader's task, not about the documentation as a thing that was built: how the sidebar is ordered, why a page sits where it does, what template each page follows, that a topic is "spread across the documentation", or what the docs choose to repeat. "Sidebar order: `start` and `sql` first, then alphabetically", "This page sits with the database commands because…", "Each leaf command gets a usage block, a table of its arguments and a note on how it refuses" and "Pick a demo from the sidebar" are all of this kind. A reader who arrives from a search result has no use for them. Say the thing itself, and put a fact that holds for a whole section once, on its hub, as a plain statement. A pointer to another part of the docs names the reader's task and links to the page for it, as in "To move your data to SurrealDB from another database, see Migrating to SurrealDB". It does not explain which section a topic belongs to, as in "Moving to SurrealDB is part of adopting it, and Integrate covers it", which makes the reader work out the docs' structure before learning where to go.

Orientation for the reader is a different thing, and whether a page needs it depends on how well the reader already knows its subject:

- **The subject is simple and familiar**, such as `DEFINE TABLE`, a data type or installing an SDK. Start with the subject itself and no preparation: "When you define a schema, `DEFINE TABLE`…". A sentence such as "This page describes `DEFINE TABLE`" is filler there.
- **The subject is new to the reader, narrow or specific, or the page is long.** Examples are a demo, a tutorial, a migration from another product, or a feature the reader has not met yet. A short preparatory sentence is fine there and often needed: "This page shows…", "This guide is for teams that run SurrealDS themselves", "The following sections demonstrate…". Without one, the page opens with an exact noun phrase such as "The history that the Vulcan, Alberta demo gives to Agent Memory…", and the reader wonders why the page assumes they already know about it.

The same goes for a sentence on a long page that says what order its sections take, advice on how to use the page ("work through the changes from the top"), and a pointer to the material ("the example below", "the table below links each task to the section that covers it"). Never replace an orientation sentence with a passive or subjectless version ("is described here", "The recipe follows.", "The SDK is installed first."), which keeps the reference to the page and loses the meaning. A rewrite has to say the same thing at least as clearly as the sentence it replaces.

This is not a rule against the words "this page". The test is whether the sentence prepares the reader for an unfamiliar subject, which is fine, or tells them how the docs were assembled, which never is.

**One home per topic.** Where a subject genuinely needs both a guide and a
reference, write both, and give them titles that survive being seen apart -
"Python quickstart" against "Python SDK", "Authenticating surreal cloud" against
"Authentication reference". Two pages called "Authentication" are
indistinguishable in a search result, in `llms.txt`, and to an agent choosing
which to fetch. Whichever page is not the authority on a mechanism summarises it
in a sentence and links; the mechanism is written out once.

**A guide is a short course, with examples of its own.** A guide under `learn/`
is read from top to bottom, so it shows every clause it teaches on the page
rather than sending the reader to the reference halfway through. It does so
with its own examples: one scenario that runs through the whole guide, such as
an audit log for a shop that gains a clause at each step. It never copies the
reference page's examples. The reference keeps one isolated example per clause
and stays the authority that search and agents are pointed to, and the guide
answers "how do I build this" where the reference answers "what does this
clause do". Two pages that show the same examples compete for the same search
and leave an agent to pick one at random. In November 2026, 11 guides shared
between 2 and 13 examples with their reference page.

`bun run check:duplicates`, which CI runs on every pull request, warns when a
change adds a page whose prose mostly appears on another page, or copies an
example from another page. It reports only what the change made similar, so a
pair of pages that is meant to match, such as the `ALTER DATABASE` and `ALTER NAMESPACE` pages, does
not warn on every edit. It never fails the build: when it warns, link to the
page that already covers the topic, or merge the two, unless the pair is
deliberate. `--all` lists every similar pair in the docs, which is where to
start a clean-up.

**What to avoid.** Promotional language, tutorial-script openers ("Let's dive
in"), padded significance, and first-person opinion in reference material.
Match existing pages in the same section when unsure.

**Write for a reader, not a listener.** A sentence that makes a claim needs a
subject and a finite verb. A speaker can deliver "Eight questions, phrased the
way a customer would phrase them" and supply the missing *are* with intonation,
and a slide can carry it because the speaker is standing beside it. A page has
no delivery, so the reader meets a noun phrase where a claim was meant and has
to assemble the sentence before reading it.

| Avoid                                                   | Use                                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `Eight questions, phrased the way a customer would:`     | `The eight questions are phrased the way a customer would phrase them:`          |
| `Same run, one row per question:`                        | `The same run gives one row per question:`                                       |
| `Lesson 04's hop, unchanged:`                            | `This is lesson 04's hop, unchanged:`                                            |
| `One expression, no hardcoded depth, no duplicated nodes.` | `One expression covers all three depths, and each document comes back once.`    |
| `Measure it:`                                            | `You can measure it with the query below:`                                       |

The telegraphic triad (`One X, no Y, no Z`) is the same fault at its most
compressed, and it fails twice over: it has no verb, and with no stated subject
the negations land on the reader, which the rule below covers. It also invites
inaccuracy, because a phrase with no verb asserts nothing precisely enough to
check - `no hardcoded depth` survived review on a page whose next paragraph said
the depth *must* be a literal.

**What stays.** Headings, table cells, list items, fence titles, `<Synopsis>`
lines, and a short label introducing a list or a code block (`A few details:`,
`Three things to know:`, `Some working numbers:`). Those are captions rather
than sentences: they assert nothing of their own, and the colon hands the
content to what follows. The test is whether the line makes a claim - if it
does, it needs a subject and a verb.

An imperative has a finite verb and belongs in a numbered step (`Load the
schema:`, `Save the statements above as schema.surql`). What fails is the bare
imperative standing in for the explanation: `Measure it:` orders the reader
around a page where the sentence should have said what the measurement shows.

**Shapes that read as generated.** Three sentence shapes mark a draft as
written by a model even when every word in it is correct. Each one is
built for rhythm, and the rhythm is what a reader notices first.

| Shape                                       | Avoid                                                                                                                           | Use                                                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A run of sentences with the same structure  | `A document store keeps content. A vector index keeps embeddings. A graph keeps relationships. None of them keeps what an agent learnt.` | `Document stores, vector indexes and graphs each keep one kind of data, and none of them records what an agent learnt or when.` |
| A list whose items all have the same build  | `A stale index, a missing permission, a dropped event: any one of them stops the pipeline.`                                     | `The pipeline stops if an index is stale, a permission is missing or an event is dropped.`                                |
| `X is not A. It is B.`                      | `Time is not a metadata field. It is a dimension of the data.`                                                                  | `A record can hold different values at different times, and a query can ask for the value at any of them.`               |

The third shape is the general form of the imputed misconception described
under **Do not presume the reader's situation**. It fails even when nobody is
being corrected, because the reader still has to take in the wrong idea
before the sentence gives the right one. State the right one. `not` stays
where it carries a fact: "fields are not part of this vocabulary and cannot
be extended" says what the reader cannot do.

The test for all three is whether the structure carries information. A
table of six functions with one sentence each is a list doing its job, and
`a document, a node in the graph and an entry in the vector index` names
three real things. What fails is the shape repeated because it sounds
finished: three parallel sentences, then a short one that sums them up.
One instance in a section can be emphasis. Several in one paragraph, or the
same contrast made twice on a page, read as generated, and readers who
notice it start to doubt the facts around it as well.

**No in-group asides.** "and nobody notices for a quarter", "each of these has
bitten someone", "this saves you a page at 3 am" assume the reader shares a
working life - fiscal quarters, an on-call rotation, a particular kind of
employer - and they read as an invitation into a club rather than as
information. This is the idiom rule with one cost added: a reader whose job
looks different is told in passing that the page was not written for them. Write
the consequence instead, which is the part that carried the information - "an
evaluation set kept outside the database can go on naming documents that were
deleted months ago and still look valid".

This is about the narrator's voice, not about example data. A stored record whose
content reads `A Friday deploy caused a two-hour outage in March` is realistic
sample data and stays.

**Do not presume the reader's situation.** The test is *who the sentence is
about*, not whether it contains a negative. Attributing a state, a practice, or a
misconception to the reader is the fault. Samsung's writing style guide gives the
same rule as "use positive expressions".

A negative is fine in two cases. It is fine when it describes what SurrealDB asks
of the reader, because it lifts an obligation. It is also fine when it names a
general subject outright, because the claim then lands on a category rather than
on this reader - "most vector stores keep no history of a superseded fact" is an
observation, and a negative attached to our own architecture ("one engine, no
plumbing to run") describes ours. What fails is the **bare** negation: with no
stated subject the reader supplies themselves, and reads it as a verdict on their
own setup.

Fine, because these describe what SurrealDB asks of the reader and remove an
obligation:

- "No need to learn another query language just for time series."
- "You do not have to author Rust yourself to benefit from SurrealDB extensions."
- "You do not need to create the table first - SurrealDB adds it on the first write."

Not fine, because each one only works if the reader is in a state we have
decided for them:

| Avoid                                          | What it presumes                                     | Use                                                             |
| ---------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------- |
| No message broker, no polling, no glue code    | Nothing states the subject, so the reader becomes it | The database is your event bus and your source of truth at once |
| One engine, not a pile of stores               | They suspected we were a pile of stores              | One engine, one transaction                                     |
| Nothing here is a mention tally. The count is… | They guessed "mention tally"                         | The count is…                                                   |
| Forget about infrastructure operations         | Ops is their burden today - and instructs them       | SurrealDB Cloud runs the infrastructure for you                 |
| Stop stitching databases together              | They stitch databases together - and instructs them  | One database for every model your app needs                     |

Two forms to watch for:

1. **Imputed practice or pain** - the sentence only holds if the reader's current
   setup is bad. Watch "glue code", "bolt-ons", "plumbing", "juggling",
   "wrestling with", "hassle" - though these are not banned words, and are fine
   against a named general subject or against our own architecture. It is the
   bare, subjectless use that lands on the reader.
2. **Imputed misconception** - the sentence answers a question nobody asked, so
   it plants the wrong idea in order to knock it down. Usual shapes: "not a…",
   "isn't just…", "Nothing here is…", "more than just…".

A negative imperative ("Stop…", "Forget about…", "Say goodbye to…") is both at
once, and never belongs in the docs.

None of this applies where the subject genuinely *is* a problem or a limit:
`> [!WARNING]` and `> [!NOTE]` bodies, prohibitions, documented limits ("eval is
denied for every subject by default"), factual permission statements ("sort
fields do not need to appear in the `SELECT` list"), API semantics that literally
stop something, and product-to-product contrast on a comparison page ("not just
embeddings" on a page about vector databases). Rewriting those costs precision
and gains nothing.

## Writing or updating documentation

When you need to write new documentation or update existing articles, make use of the `documentation` skill (`.agents/skills/documentation/SKILL.md`).


### Typical workflow

1. Draft with technical-writing.
2. Humanize explanatory prose.
3. Check British English and links.
4. `bun run qa` and `bun run qc`.

## Environment variables and flags

Settings are documented in two places, and a change to one usually needs the other:

- The [environment variables](src/content/reference/server/environment-variables.mdx) page and the command pages describe each setting in the current release.
- The [version history chart](src/content/reference/server/environment-variables-by-version.mdx) shows which `SURREAL_` variables and `surreal db` flags each release had, with their first and last versions and their defaults. Its data is `public/cli-history/data.json`, which `public/cli-history/history.html` and `history.js` render.

The chart covers tagged releases only, read from the source at each tag, so it changes when a release is tagged rather than when a page is edited. After a release, regenerate it:

```bash
git -C ~/surrealdb fetch --tags
bun run generate:cli-history
```

`scripts/cli-history/generate.ts` reads every release tag of a local clone of surrealdb/surrealdb (`~/surrealdb`, or `SURREALDB_REPO`) with git only, takes release dates from `gh release list`, and writes `public/cli-history/data.json`, with its intermediate files in `generated/cli-history`. A run over all tags takes under a minute. Then update the version the page names as its latest, which appears in its `description`, its opening paragraph and its scope section. Check the diff of `data.json` before committing: a new tag should add a tag entry and extend or close ranges, and an unexpected swing in the counts the script prints usually means a source file moved and the extractor needs a new path.

`bun run check:cli-reference`, which CI also runs, compares the pages with the newest stable release in `data.json`. Every `SURREAL_` variable in that release needs a row on the environment variables page, every row must name a variable some release has had, or carry a `<Since>` badge that names a version newer than that release, or `Latest`, in which case the check lists it as waiting and looks at it once that version is tagged, a row for a variable the release no longer has must give a version in the row or in its section's opening, and a numeric default must match the source. Every flag must be mentioned on its command's page. A variable or flag that is not a setting for users, such as one read at compile time, one only debug builds read, or a hidden flag, goes in `INTERNAL` or `HIDDEN_FLAGS` in `scripts/check-cli-reference.ts` with the reason. Every other setting is documented: there is no list for settings still to write up, so after regenerating the data for a new release, run the check and write a row for each new setting it reports in the same change. Take the description and default from the setting's doc comment at that tag, and add a `<Since>` badge with the version it first appeared in.

When a page documents a setting as added, removed or changed in a version that is already tagged, check that the chart agrees. A setting that is documented on a branch for an unreleased version, such as `3.4` for 4.0, goes into the chart once that version is tagged.

## System information

The [system information](src/content/reference/server/system-information.mdx) page lists every key that SurrealQL itself reports: the `INFO FOR` statements, the session parameters (`$session`, `$auth`, `$token`, `$access`), the `session::` functions and the plan that `EXPLAIN` returns. The page and its chart are generated, not written by hand:

```bash
bun run generate:system-info             # the newest stable release
bun run generate:system-info --all       # every stable release since 2.0.0
```

`scripts/system-info/generate.ts` runs each release with the `surreal` launcher (`surreal install db@X` puts a release beside the default and `surreal +X db` runs it), starts a server on a spare port, signs in as root and as a record user, runs the statements in `scripts/system-info/probe.ts` and keeps the keys and their types, never the values. The result is `public/system-info/data.json`, which `public/system-info/history.html` renders and `scripts/system-info/page.ts` turns into the page. Only the newest release is probed in CI, which runs `generate:system-info` and fails on `git diff --exit-code`, as it does for `llms.txt`.

A key that a release adds needs a sentence in `scripts/system-info/descriptions.ts`, and the script stops until it has one. Do not edit the page by hand: the next run overwrites it. Change the sentence, the section text in `page.ts` or the statements in `probe.ts` instead. A new kind of report, such as another predefined parameter, is a new entry in `PARAMETERS`, `INFO` or `EXPLAIN` in `probe.ts`. The data is only as complete as the statements that probe it, so when a release adds a `DEFINE` statement, add it to `SETUP` for its keys to appear in the `STRUCTURE` variants.

### Error kinds and codes

The [error kinds and codes](src/content/reference/server/error-reference.mdx) page lists every kind, reason and wire code that an error can carry. It is generated like the system information page:

```bash
bun run generate:errors             # the newest stable release
bun run generate:errors --all       # every stable release since 3.0.0
```

`scripts/errors/extract.ts` reads `surrealdb/types/src/error.rs` at each tag, with the doc comment of each kind and reason as its meaning, and `generate.ts` writes `public/errors/data.json` and the page. A release that adds a kind, reason or code changes the page, and CI fails on `git diff --exit-code` until the change is committed. A release whose tag is not yet in the public repository, such as one that exists only in `surrealdb-private`, cannot be read in CI: the script keeps the committed data for it and warns, and `check:capabilities` skips it. Regenerate with `SURREALDB_REPO` pointing at a clone that has the tag, and commit the result. Do not edit the page by hand: change `KIND_MEANINGS` or `CODE_NAMES` in `generate.ts`, or the doc comment in the engine, instead. The hand-written [Errors](src/content/reference/server/errors.mdx) page keeps the shape of an error and how to handle each one, and links to the generated lists.

### Protocol names by version

The [protocol names](src/content/reference/server/protocol-names-by-version.mdx) page lists every RPC method, CBOR tag, HTTP route name and experimental feature name, with the release that added it and the release that removed it. It is generated after a release, like the version history chart:

```bash
bun run generate:protocol
```

`scripts/protocol/extract.ts` reads the `Method::parse` match, the `TAG_` constants of the CBOR converter and the `FromStr` match of `RouteTarget` and `ExperimentalTarget` at each stable tag since 2.0.0 from the clone at `~/surrealdb` (or `SURREALDB_REPO`), trying each path the file has had, and `generate.ts` writes `public/protocol/data.json` and the page. CI does not run it, because it reads every release. A name that a release adds needs a sentence in `generate.ts`, and the script stops until it has one. Do not edit the page by hand: change the sentence, or the extractor when a source file moves.

### Functions and constants by version

The [functions by version](src/content/reference/server/functions-by-version.mdx) page lists the functions and constants that each release since 2.0.0 added or removed. It is generated from `src/data/function-history.json`, which `bun run generate:function-history` writes from the engine source after a release:

```bash
bun run generate:function-page
```

`scripts/function-history/page.ts` reads the data and the headings of the function pages, so each function links to the heading that documents it, and needs no clone of the engine. It also writes `public/function-history/data.json`, which the table on the page reads (`history.html` and `history.js` beside it). The paths that answer to another path are listed in `ALIASES` in that file, left out of the table and named at the end of the page, and the script stops when one of them or its target is not in the data. CI runs it and fails on `git diff --exit-code`. Do not edit the page by hand: the next run overwrites it.

### Surreal Sync commands

The [Surreal Sync command reference](src/content/reference/surreal-sync/commands.mdx) lists every `surreal-sync from` command with its flags, environment variables and defaults. It is generated from the `--help` output of a Surreal Sync binary, after each Surreal Sync release:

```bash
bun run generate:surreal-sync --release 0.7.0 --binary ~/surreal-sync/target/release/surreal-sync
```

Releases publish Linux binaries only, so on another platform build the tag with `cargo build --release`. Pass the tag to `--release`, because the version a binary reports can lag behind its tag. Do not edit the page by hand: change `scripts/surreal-sync/generate.ts` instead. The hand-written [Surreal Sync](src/content/reference/surreal-sync/index.mdx) page covers installation and the structure of the commands, so check it against each release as well.

### Capabilities names

The [capabilities reference](src/content/reference/server/capabilities.mdx) is written by hand, and `bun run check:capabilities` keeps its lists of names current. It reads the `RouteTarget` and `ExperimentalTarget` enums of the newest stable release and fails, in CI as well, when the route names table or the experimental features table lacks a name, or lists one the release does not accept. The [capabilities guide](src/content/learn/security/authorization/capabilities.mdx) in Learn shows when to use each kind of capability and links to the reference for the names. The settings themselves, with their flags and defaults, are covered by `check:cli-reference`.

## Deployment targets

Vercel serves production. A Cloudflare Worker (`docs`) is built
from the same code for previews and for the move off Vercel; nothing about the
Vercel build changes.

```bash
bun run build:cloudflare    # Workers build (DEPLOY_TARGET=cloudflare)
bun run preview:cloudflare  # build, then wrangler dev
bun run test:routes         # check the compiled route table
```

- `vercel.ts` stays the one place routing rules are written. Vercel serves them
  from its edge; `scripts/generate-edge-routes.ts` compiles them into
  `generated/edge-routes.json` and `src/lib/edge-routes.ts` applies them in the
  Worker, in Vercel's order. A rule added to `vercel.ts` or `redirects.ts`
  reaches both.
- The Worker takes no zone route. The apex Worker in the www repo reaches it
  through a service binding (`DOCS`) with `/docs` stripped, as the Vercel
  rewrite does today.
- Responses on any host other than `surrealdb.com` (previews, `workers.dev`)
  carry `X-Robots-Tag: noindex, nofollow`.
- `/api/search` and `/api/feedback` are shared handlers in `src/lib/api/`;
  `api/` holds the Vercel adapters. On Cloudflare `SURREAL_ENDPOINT` must be an
  `https://` URL, because Workers cannot open an outbound WebSocket.
- Search indexing (`postbuild`) runs on Vercel production builds and the
  re-index workflow, never in the Workers build.
- The index holds the text `search/scripts/crawler.ts` extracts from each
  page and each `##` section. A section with no prose, such as one that holds
  only a code block, gets no entry of its own, so give each section a
  sentence that says what it shows. `bun run check:search-text` fails when
  extraction stops working.

## Content collections

Content lives in `src/content`. Frontmatter schemas live in
`src/utils/schema.ts`.

### Plugin configuration (`vite.config.ts`)

- `contentDir`: `"src/content"`
- `lastModified`: `false` - page dates come from `generated/last-modified.json`
  instead (see [Page dates](#page-dates))
- `drafts.field`: `"draft"`, `includeDrafts`: `false`
- `ssr.external`: includes `"vike-content-collection"`

### Collection ids are directory paths

A collection is any directory under `src/content` holding a `+Content.ts`, and
its id is that directory's path relative to `src/content`. So
`src/content/operate/instances/+Content.ts` declares the collection
`operate/instances`. Renaming a directory renames the collection id, which then
has to be updated everywhere the id is named (see below).

The collections are `index` (the root catch-all, serving `/docs/<slug>`), one per
section under `integrate/*`, `learn/*`, `operate/*`, `reference/*`
and `agent-memory/*` (plus `agent-memory/index` for `/docs/agent-memory`).
Labs entries are not a collection: see [Labs](#labs).

Every doc collection's `+Content.ts` is the same boilerplate:

```ts
import { defineCollection } from "vike-content-collection";
import { pageSchema } from "~/utils/schema";

export const Content = defineCollection({
    schema: pageSchema,
    type: "both",
});
```

> [!IMPORTANT]
> `+Content.ts` belongs at the collection root only. Discovery recurses
> unconditionally, so a nested `+Content.ts` registers a second collection over
> the same files and each file is indexed twice. Nested folders are structured by
> directory depth plus `__category.json`.

### Schemas (`src/utils/schema.ts`)

- **`pageSchema`** - `title`, `description`, `position`, `icon`, `hidden`, all
  optional. It is a Zod `strictObject`, so an unknown frontmatter key is a build
  error. `icon` must be a member of `SECTION_ICONS_NAMES` (`src/utils/icons.ts`).
- **`labSchema`** - one Labs entry, checked by `bun run generate:labs` and
  `bun run generate:labs-blog` rather than by a collection. `title`, `date`,
  `stage` (journey: Explore to Operate), `format` (what kind of thing it is) and
  `author` required; `description`, `url`, `topics`, `languages` and `snippet` optional.
  The values live in `src/utils/labs.ts`.

`type: "both"` means `__category.json` files are collection entries as well, and
they are validated by the same `pageSchema`. A folder's `__category.json` carries
the section `title`, `position`, `icon` and `hidden` for that subtree. Anything
enumerating a collection has to filter slugs ending in `__category`.

### Slugs and URLs

A slug is the file path relative to the collection root with the extension
stripped, each segment passed through `github-slugger` (dots are dropped, so
`v1.x` becomes `v1x`), and a trailing `index` removed.

There is no `urlForCollection`. The URL prefix is the optional third argument to
`resolveDataFromCollection` in the page group's `+data.ts`, defaulting to the
collection id:

| Collection           | `+data.ts` call                                   | URL                             |
| -------------------- | ------------------------------------------------- | ------------------------------- |
| `operate/instances`  | `(context, "operate/instances")`                  | `/docs/operate/instances/<slug>` |
| `index`              | `(context, "index", "")`                          | `/docs/<slug>`                  |
| `agent-memory/index` | `(context, "agent-memory/index", "agent-memory")` | `/docs/agent-memory/<slug>`     |

### Section hubs

`integrate`, `learn`, `operate` and `reference` are directories full of
collections, not collections themselves - a `+Content.ts` at that level would
recurse into the collections beneath it and index every page twice. So the hub
page for each lives in the **root `index` collection**: `src/content/index/learn.mdx`
is what serves `/docs/learn`.

Each is also the `href` on its `NavMenuGroup` in `src/components/Layout/nav.ts`,
which is what makes the top-nav label a link rather than a menu opener. Adding a
section means adding both, or the label goes back to naming a page that does not
exist. The section hubs 404'd until September 2026, which left the sections unlinkable,
unrankable, and unguessable by an agent constructing a path.

The cards on a hub page are drawn from the sidebar, so the two cannot list different things. `<SectionCards />` shows a card for each group of the section's sidebar, in the sidebar's order, and takes the card's text from the group's `__category.json`: `title`, `description`, and `picto` (an `@ui/picto...` name, or a name from `src/lib/icon-scope.ts` such as `LightRust`, with `pictoDark` for its dark counterpart). A hub that splits its groups under headings gives each heading its own `<SectionCards paths={["/reference/cli", ...]} />`, naming the groups it shows, in order, and `<SectionCards>` also takes extra cards, such as a page that is not a group, as children. A new collection under `learn`, `integrate`, `operate` or `reference` needs a `description` and a `picto` in its `__category.json`, and then it appears in the sidebar and on the hub together. A section that is one flat list of pages, such as the Agent Memory Operate and Reference hubs, uses `<SectionCards pages={true} />`, and each card takes its text from the page's frontmatter `description`. A group whose landing page is the hub itself, such as Learn inside the Agent Memory Learn hub, gives its own parts as the cards. The cards come from `hubCards` and `hubPages` in `src/utils/navigation.ts`, which supply the page data, the raw `.md` of a hub and `llms-full.txt` alike, and the link graph reads them from `sectionCardTargets` in `search/scripts/links.ts`, where a new hub needs an entry in `HUB_SECTIONS`. A page that lists the pages of a folder uses `<FolderCards path="/agent-memory/integrations/frameworks" />`: one card for each page directly inside the folder, with the logo set by the page's own `picto` and `pictoDark` frontmatter. A logo is `@ui/brand...` from `@surrealdb/ui`, which `UI_ASSETS` in `src/utils/image-urls.ts` has to list. The kit names a mark after its own artwork, so a pair is `picto: "@ui/brandMastraDark"` for the light theme and `pictoDark: "@ui/brandMastraLight"` for the dark one, and a page with no logo shows its title alone. `bun run check:links` fails when a group of the sidebar has no card on a hub that lists its groups by `paths`, when a path names no group, and when a card has no `description` or `picto`, so a new collection cannot be left off its hub. A dev server reads `__category.json` when it starts, so restart it after changing one.

### The same five sections in both products

The database docs and Agent Memory have the same top bar, in the same order:
**Get started, Learn, Integrate, Operate, Reference**. A reader who knows where
something is in one product can find its counterpart in the other, so keep the
two aligned when adding a section or moving a page:

| Section     | Database                                                                  | Agent Memory                                                             |
| ----------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Get started | Overview, running SurrealDB, language quickstarts, agent setup            | Welcome, quickstarts                                                     |
| Learn       | `learn/*`: database basics, querying, schema, data models, security, extensions, and examples (demos, tutorials, showcase) | `agent-memory/learn`: mental model, ingest to tuning, architecture, plus the examples (showcase, tutorials) in the menu |
| Integrate   | `integrate/*`: integrations, AI agents, embedding, migrating              | Integrations and migration guides                                        |
| Operate     | `operate/*`: Cloud instances, Earth, organisations, enterprises, observability, self-hosting, upgrading | `agent-memory/operate`: Enterprise deployments and configuration |
| Reference   | SurrealQL, protocols, server reference, extensions, CLI, Studio, SDKs     | REST API, MCP tools, CLI, SDKs, configuration                            |

A page goes in the section whose job it does in the other product too:
concepts and examples under Learn, connecting to code and tools under
Integrate, running and configuring under Operate. The names are chosen so that
neither suggests a step towards the other. The Agent Memory Integrate hub is
`agent-memory/index/integrate.mdx`, in its root collection like the database
hubs, because its pages live in the `integrations` and `examples` collections.

Integrate and Operate divide by where the reader is with SurrealDB. Integrate
is adopting it: connecting code and tools, embedding the engine, and moving
data, schemas and queries over from the product the reader used before.
Operate is running it once an application depends on it: deployments, accounts
and members, backups, monitoring, schema rollouts and upgrades to a newer
SurrealDB version. To place a page, ask whether its reader is still choosing
and adopting, or already responsible for a running system. Moving from
PostgreSQL or from Mem0 is Integrate, and moving from SurrealDB 3.x to 4.x is
Operate. A tool that keeps syncing data in, such as a Kafka consumer, is an
integration rather than a migration. A tool that serves both, such as
SurrealKit with its type generation and its schema rollouts, stays whole in
the section of its main job. Each hub says in a sentence where the other
section's nearest topic is, so a reader who guesses wrong is one link away.

Each level of navigation appears in one place. The top bar lists the sections,
a section's menu and hub page list its parts, and the sidebar lists the whole
section as one tree: a group for each part, which is a collection, with the
group you are in open and the others closed. A group's heading links to its
landing page, and its arrow opens it in place. `buildSectionNavigation` builds
the tree from the collections of a section, which `SECTION_COLLECTIONS` in
`src/utils/navigation.ts` lists, so a new collection under `learn`,
`integrate`, `operate` or `reference` joins its section's sidebar without a
change there. The hub pages live in the root `index` collection, so
`buildNavigation` leaves them out of the Get started sidebar, and a hub page
shows the same tree as the pages of its section, with every group closed. The
Get started sidebar of each product uses the groups too, and so does a section
that is a single collection, such as Agent Memory's Integrate. Every row at the
top of a sidebar is a group and no page stands alone: `groupsFromSections`
makes the first page of the first section the heading's page and its other
pages the group's rows, and a first section that is a single page becomes the
heading of the section after it. The group that holds the current page is open.
A section hub opens no group, because its cards are the place to start and the
headings of an open group would look selected. On any other page that no group
holds, the first group opens as the place to start, if it has twelve rows or
fewer, and so does the first part inside an open group.

The product switch at the top of the sidebar goes to the other product's home,
except on a page that `COUNTERPART_PAGES` in `src/utils/product-counterparts.ts`
pairs with a page in the other product. There it goes to that page: from a
section hub to the same hub, and from the JavaScript SDK reference, or any page
under it, to the Agent Memory JavaScript SDK. Add a pair only where both pages
cover the same thing, so that most pages still switch to the home page. When a
paired page moves, update its path there; `bun run check:links` fails on a
pair that names no page.

Previous and Next at the foot of a page follow one reading order over both
products, built by `adjacentPages` in `src/utils/page-sequence.ts`. It lists the
pages of each sidebar in sidebar order, section by section in the order of the
top bar (Get started, Learn, Integrate, Operate, Reference, each section
starting at its hub page), the database docs first and then Agent Memory. The
last page of Agent Memory leads back to `/docs`, and the first page has no
Previous. A link that crosses into another part says where it goes, such as
`Next - Integrate`. A page that no sidebar lists, such as a hidden page, uses
the neighbours in its own collection's sidebar. A new section joins the order
through `SEGMENTS` in that file.

### Adding content

1. Create a `.md` or `.mdx` file in the appropriate `src/content/<collection>/` folder.
2. Add YAML frontmatter matching `pageSchema`.
3. Ordering comes from `position` in frontmatter for pages and from
   `__category.json` for folders. Both default to `0` and ties fall back to
   filesystem order, so set `position` explicitly on anything you add or move.
   A position is a whole number, and the schema refuses anything else. To place
   a page between two others, add one to the position of every sibling after
   it, `__category.json` folders included, instead of using a fraction such as
   `5.5`.
4. The title of a folder's landing page contains the folder's label in the menu, which is the `title` in its `__category.json`. The page title may extend the label so that it stands alone in a browser tab or a search result (`Python` and `Python SDK`, `Graph` and `Graph model`), but it may not replace it: a reader who opens `Database basics` and finds a page titled `What is a database` cannot tell the two belong together. A menu label may drop a word that its parent already supplies, and the page title keeps it.
5. Never name a file after the folder it sits in. `authentication/authentication`
   says the same word twice in the URL and reads as a mistake; if the page is the
   folder's landing page it is `index`, and otherwise it is named after itself.

### Adding, renaming, or moving a collection

The content side needs `src/content/<id>/+Content.ts` and `__category.json`. The
page group `src/pages/<url-prefix>/` needs `+route.ts`, `+data.ts`, `+Page.tsx`,
`+Layout.tsx` and `+sitemapUrls.ts`. Then update:

- `src/utils/collections.ts` - `COLLECTION_ROUTES` powers the raw `.md` endpoint.
  Most specific prefix first; the `{ prefix: "", id: "index" }` catch-all stays last.
- `src/components/Layout/nav.ts` - top-nav hrefs are hardcoded.
- `redirects.ts` - old URLs to new URLs (see below).
- `public/llms.txt` - generated by `scripts/generate-llms-txt.mjs` from the
  content tree, on `prebuild` and via `bun run generate:llms`. Do not edit it by
  hand; the only hand-written parts are the script's `PREAMBLE` and
  `VERSION_NOTES`. It reads
  collection ids and URL prefixes out of the page groups' `+data.ts` calls, so a
  renamed collection cannot silently leave dead links here - but regenerate and
  commit the result in the same change.
- `src/utils/product.ts` - only when introducing a new product (`surrealdb` |
  `agent-memory`).
- `src/pages/agent-memory/index/+route.ts` - add the segment to
  `AGENT_MEMORY_SIBLING_SECTIONS` when the collection sits under `/agent-memory`.
- `search/src/handler.ts` and `search/scripts/crawler.ts` - the search product
  filter and the crawler's URL-prefix map are both keyed on the path prefix.

### Redirects

Redirects live in `redirects.ts` (the `docsRedirects` array), read by `vercel.ts`
in production, compiled from `vercel.ts` for the Cloudflare Worker (see
[Deployment targets](#deployment-targets)), and read by
`plugins/vite-dev-redirects.ts` in dev and preview. There is
no `aws/` directory.

`www.surrealdb.com` rewrites `/docs/(.*)` to this project with the `/docs` prefix
**stripped**. Two rules follow from that:

- `source` must **not** include `/docs`. A `/docs/…` source can never match.
- `destination` **must** include `/docs`. It becomes a browser-facing `Location`
  header resolved against `surrealdb.com`, where the docs only exist under `/docs`.

Use `statusCode: 301` for content moves. Rules are matched in array order with no
specificity scoring, so list page renames before the folder rule that would
otherwise swallow them, and deeper folders before their parents. Follow
`cloudAndDeploymentRedirects` as the model.

Two things to check alongside a move:

- The `www.surrealdb.com` repo has its own `/docs/*` redirects in
  `redirects.json`, and they run first. When you move a page a www entry already
  points at, repoint that entry instead of leaving a second hop.
- A missing page **404s**, so a missed redirect is loud rather than silent.
  Watching for 404s is a real check. The one exception is a folder with no page
  of its own, which 301s to its first child.

  This used to be a 302 one segment up, applied to every miss, and the change is
  the reason to trust 404s now: a stale link landed on a section index that said
  nothing about what was asked for, and a crawler recorded a redirect rather
  than a gap. Twelve unreachable tutorials went unnoticed for seven weeks that
  way, each answering 302 and resolving to a page that returned 200.

### Short URLs

`/docs/<word>` answers for the words a reader types and an agent constructs before it has seen the navigation: `/docs/python`, `/docs/kubernetes`, `/docs/select`, `/docs/define-table`, `/docs/string` for the string functions and `/docs/strings` for the data type. The list is `short-urls.ts`, and `redirects.ts` adds it after every other rule as 302s, because each one names the current best page for a word rather than a page that moved. When a page moves, change its target in `short-urls.ts` and keep the word.

Part of the list is chosen by hand and part follows the reference tree: every statement, `DEFINE` and `ALTER` page, clause, `surreal` command, function family and data type has one. `bun run check:links` fails when a target is not a page, when a word would hide a page or is taken by an earlier redirect, when a word is listed twice, and when a page in one of those reference folders has no short URL, so a new statement is reported until it gets one.

The www repo's `redirects.json` runs first and already maps a few of these words, such as `install` and `cloud`. Where it does, its target is the one a reader gets, so keep the two the same, or remove the www entry and let this list answer.

## Content components

Markdown pages can use a small set of React components. Most are registered in
`registerMarkdownComponents` (`src/utils/markdown.tsx`); `<YouTube>` and
`<SurrealistMini>` come from `@surrealdb/ui` instead, so do not expect to find
every component in that file.

| Component                        | Use                                                           |
| -------------------------------- | ------------------------------------------------------------- |
| `<Synopsis>`                     | Usage or signature line for a command or method.              |
| `<OptionsTable>`                 | Reference table of CLI options, arguments, or SDK parameters. |
| `<Boxes>` with `<IconBox>`       | Card grid of links, used on section landing pages.            |
| `<Edition value="enterprise" />` | Community or Enterprise badge.                                |
| `<Version sdk="…" />`            | Inline current version number for an SDK.                     |
| `<YouTube code="…" />`           | Embedded video. The `code` is the YouTube id.                 |
| `<SurrealistMini query="…" />`   | Runnable query embed of a live editor.                        |
| `<DemoEmbed pages={[…]} />`      | A page from `public/` in a frame, such as a showcase demo.    |
| `<Details summary="…">`         | A block, such as a long example, closed under a summary line. |
| `<QueryMethods />`               | Cards for the ways to query SurrealDB, from `src/utils/query-methods.ts`. |
| `<SdkCards />`                   | Cards for the ten SDKs, from `src/utils/sdks.ts`.             |

`<CodeWithOutput>` is absent from that table on purpose: `wrapOutputPairs` inserts
it around an output pair while parsing, and no page writes it by hand.

**A list that appears on several pages is one element.** The ways to query SurrealDB and the SDKs are each written once, in `src/utils/query-methods.ts` and `src/utils/sdks.ts`, and a page shows them with `<QueryMethods />` or `<SdkCards />`. A new SDK or wire protocol is one entry there, and every page that shows the list gains it. The raw `.md` endpoints render each as a bullet list, and `COMPONENT_LINKS` in `search/scripts/links.ts` counts their links in the link graph. A page does not copy the list by hand.

> [!IMPORTANT]
> Braced attribute values are parsed as **JSON**, not JavaScript. Object keys and
> strings need double quotes; an invalid value is dropped with a console warning.

> [!WARNING]
> **Raw HTML is stripped, silently.** The markdown pipeline renders registered
> components only, so a hand-written `<iframe>` produces nothing at all - no error,
> no empty box, and the tag's contents still appear in the page source, so grepping
> for `youtube` finds a video that no reader can see. Two pages carried a dead
> `<iframe>` this way until a reader reported one of them. Always embed a video with
> `<YouTube code="…" />`, and leave a blank line between the preceding paragraph and
> the tag so it parses as its own block.

### `<SurrealistMini>`

Pass the SurrealQL as a **`query`** attribute, with display options as sibling attributes:

```mdx
<SurrealistMini orientation="horizontal" query="CREATE person:john SET name = 'John';
SELECT * FROM person;
" />
```

Pick the attribute delimiter the query itself does not contain: `"` normally, or `'` where the SurrealQL uses double-quoted strings.

> [!WARNING]
> **Do not use a `url` attribute.** `url` is a valid key on the component's config type, but the markdown path drops it when it builds the iframe source, so the embed renders as an **empty editor** with no error. Neither the URL nor the `?query=` inside it survives. Eight pages carried a dead embed this way until a reader reported one of them, and the page still looked right because the iframe was there at its full size.

A `url` embed also costs the raw `.md` endpoints. The converter in `src/utils/mdx-to-markdown.ts` recovers the query from `?query=` as a fallback, but it then also emits the whole percent-encoded URL as a "Run this example" link - between 500 and 1,700 characters of unreadable blob per embed. The `query` form emits a clean ` ```surql ` fence and nothing else.

> [!WARNING]
> **No blank lines inside the attribute.** MDX ends a JSX flow element at a blank line, so a query containing one closes the attribute early: the editor gets the first part, and the rest of the query plus the literal `" />` render as body text on the page. Separate sections of a long query with `--` comments instead. This is the one failure here that is visible to a reader, and it still passed review twice because the leaked text reads like prose unless you look closely.

> [!WARNING]
> **Never write `` query={`…`} ``.** A braced value must be JSON, and a template literal is not, so the value is dropped and the embed renders as an empty editor. Four embeds on one page were dead this way. Use a quoted string.

Every one of these failures renders an iframe at full size, so a page looks correct whether or not the editor has anything in it. Reading the page is not a check. Compare the iframe count against the number carrying a query:

```bash
curl -s http://localhost:4321/docs/<path> \
  | grep -o '<iframe[^>]*src="[^"]*"' | tee /dev/stderr | grep -c 'query='
```

Any iframe without `query=` is a dead embed. To sweep for leaked attribute text, search the rendered page for `&quot; /&gt;` rather than `" />` - the page serves it entity-encoded, and grepping for the raw form finds nothing.

### Runnable code blocks

A SurrealQL fence can run where it stands. Add a `runnable` attribute to its info string, and the block gets a **Run Query** button that swaps it for an embedded Studio holding the same query, with **Close** to go back to the block. The attribute's value is a list of `key="value"` pairs that `@surrealdb/ui` passes to the embedded Studio, so it takes the same keys as `<SurrealistMini>`. The one most pages need is `dataset`, a path on datasets.surrealdb.com:

````mdx
```surql runnable='dataset="/datasets/drone-navigation/schengen.surql"'
SELECT * FROM place;
```
````

Put the whole value in single quotes and each pair's value in double quotes. The info string's parser reads `'…'` as one value, and `@surrealdb/ui` then splits the pairs inside it. A bare `runnable` with no value runs the query against an empty database. www.surrealdb.com uses the same attribute, so the syntax carries over between the two sites.

Use a runnable block when the code is already part of the page's text, as in a tutorial step. It stays an ordinary block until a reader asks for it, so a `title="Output"` fence below still pairs with it, and the dataset downloads only on the first **Run Query**. Use `<SurrealistMini>` for an editor that should be open as soon as the page loads. Leave a block plain when running it against the dataset would fail, such as a listing of the `DEFINE` statements the dataset already contains.

The button is rendered in the browser, so `curl` cannot see it. Count the buttons in the page from the browser console instead, and compare the number with the runnable fences in the source:

```js
[...document.querySelectorAll("button")].filter((b) => /Run Query/.test(b.innerText)).length;
```

### `<Synopsis>`

Write the usage lines as the block body:

```mdx
<Synopsis>
surreal cloud instance create [OPTIONS] <NAME>
</Synopsis>
```

The markdown pipeline moves the body into the `command` attribute before parsing,
so metasyntax (`[NAME]`, `<TYPE>`, `...`) reaches the renderer verbatim -
children would be parsed as inline markdown and lose it. `label` defaults to
`Usage`; use `label="Signature"` for SDK reference. There is deliberately no copy
button, because a synopsis is not paste-ready.

### `<OptionsTable>`

```mdx
<OptionsTable
	title="Options"
	options={[
		{ "name": "--type", "short": "-t", "value": "<TYPE>", "env": "SURREAL_CLOUD_TYPE", "description": "Instance type to provision." },
		{ "name": "--replicas", "type": "number", "default": 1, "description": "Number of `scale` plan replicas." }
	]}
/>
```

Each row needs `name` and `description`; `short`, `value`, `type`, `default`,
`env` and `required` are optional. The `Type`, `Default` and
`Environment variable` columns render only when a row uses them, so a table never
carries a column of em-dashes. Use `value` for CLI placeholders and `type` for
SDK parameter types. Backtick spans inside `description` render as inline code.

## The docs home page

`src/content/index/index.mdx` is built from the home components in
`src/components/DocsHome`: a `<HomeHero>` with the agent setup card, then one
`<HomeRow>` for each question a new reader has, holding `<HomeTile>`s,
`<SdkTiles />`, `<AgentTiles />` or `<HomeSection>` cards. It holds no code: the
first connection in each language lives in that language's quickstart under
`src/content/index/languages`. The SDK tiles come from `SDKS` in
`src/utils/sdks.ts` and the agent tiles from `AGENTS` in `src/utils/agents.ts`,
so a new SDK or agent is added there and appears on the home page with no edit
to the page. Each home component has a rule in `src/utils/mdx-to-markdown.ts`,
so a new one needs a rule there too, or the markdown copy of the page shows its
raw tag.

## Tab groups and remembered choices

Groups in a `<Tabs>` with the same `syncKey` switch together. Whether the choice also follows the reader to other pages depends on the key: `REMEMBERED_KEYS` in `src/utils/synced-tabs.ts` lists the keys that do. A key belongs on the list when the choice says something about the reader that is still true on the next page, such as how they deploy, their language, shell or package manager. Any other key links groups on its own page only, and a group with no key switches by itself.

| Key | Labels |
| --- | --- |
| `language` | `Rust`, `JavaScript`, `Python`, `Go`, `.NET`, `Java`, `Kotlin`, `PHP`, `Swift`, `Mojo` |
| `node-package-manager` | `bun`, `npm`, `yarn`, `pnpm` |
| `operating-system` | `macOS`, `Linux`, `Windows` |
| `shell` | `Bash`, `PowerShell` |
| `python-sync-async` | `Synchronous`, `Asynchronous` |
| `sql-dialect` | `PostgreSQL`, `MySQL` |
| `surrealdb-version` | See **Version tabs** |
| `deployment` | `SurrealDB Earth`, `Start and Scale`, `Self-hosted`, as [Deployment types in Operate](#deployment-types-in-operate) describes |

A page that sets the choices against each other, such as a comparison of two languages or a page that shows one query language beside another, uses no key from this list, so that reading it does not change what other pages show.

### Deployment types in Operate

A reader of the Operate section has usually chosen how to deploy, so each page says whether it applies to them. Each page falls into one of three cases:

1. **The subject is the same however SurrealDB is deployed**, such as schema migration. The page needs nothing.
2. **Each type of deployment has something of its own to say**, such as backups or logging. Put what differs in a `<Tabs syncKey="deployment">` group with the labels `SurrealDB Earth`, `Start and Scale` and `Self-hosted`, in that order, under a `## <Topic> by deployment` heading near the top of the page. Earth comes first because it is the kind of instance a new customer gets by default, and the first tab is the one a reader sees before choosing.
3. **The page applies to only some types**, such as PrivateLink. Name them in the opening paragraph, as in "A self-hosted SurrealDB server…" or "A Start or Scale instance…", so that "an instance" or "the server" is not left to be guessed.

In a tab group, keep what every deployment shares above the tabs, and start each tab's text by naming its deployment, because the raw `.md` endpoints and search can show a passage without its tab label. Where the rest of the page covers only one type, say so directly after the group, as in "The sections below apply to a self-hosted server." A type with no such feature gets a tab that says so, and a tab states only what has been confirmed for that deployment: where that is not known, clarify the page as in case 3 instead of adding tabs.

## Concept pages share their addresses across SDKs
The choice filters steps, not awareness. A step is something the reader does, such as a command, a setting or a procedure, and a step that works for only some deployments goes in their tab, so that a reader never reads past another deployment's instructions to find theirs. A short mention of what another deployment offers, such as the fact that a `surreal cloud` command exists, can stay outside the tabs once, because it costs a sentence and the reader can still choose that deployment. The test is whether a reader on this deployment could act on the sentence here: if they could, it is a step and goes in a tab, and if not, it can stay where it is, provided it names the deployment it is about, as in "Manage SurrealDB Cloud organisations and instances with `surreal cloud`".


An SDK reference puts its guides under `/docs/reference/<sdk>/concepts/<concept>`,
and the same concept has the same slug, title and sidebar position in every SDK.
A reader who knows `/docs/reference/javascript/concepts/executing-queries` can
swap the language in the address and land on the topic in another SDK, such as
`/docs/reference/dotnet/concepts/executing-queries`. The shared concepts are
`connecting-to-surrealdb`, `authentication`, `executing-queries`,
`live-queries`, `multiple-sessions`, `transactions` and `value-types`, with
`data-manipulation`, `error-handling` and `import-and-export` in most SDKs.
A concept only one SDK needs keeps a slug of its own, such as `codecs` for
JavaScript or `dependency-injection` for .NET.

A method does not get a page of its own, with one exception described below.
It is a section of the concept page that it belongs to, with a heading such as ``## `.Select<T>()` {#select}`` that
carries the method's name as its anchor, a one-line description, the signature,
a table of arguments and an example. The page opens with a table that links each
method to its section. Reading the method's name from the concept page is how a
reader inside one SDK finds it without leaving that SDK. Server behaviour that
holds in every language, such as what a token lets a connection do, is written
once on the page for the protocol and linked from the SDK.

The exception is an SDK whose methods carry reference of their own, which is the
Rust SDK: `query()` alone runs to more than two thousand words, and each method
page links to its entry on docs.rs. Its method pages stay under
`reference/rust/methods`, and its concept pages for the shared slugs are short
hubs that explain the topic in a paragraph and list the methods that belong to
it in a table. The address still works when the language is swapped, and the
method reference is not copied into the guide.

`bun run check:sdk-parity` fails when an SDK lacks a concept that every SDK has,
when a page that most SDKs have is missing and `KNOWN_GAPS` in
`scripts/check-sdk-parity.ts` does not give the reason, when a recorded gap has
been filled, when a page uses another spelling of a shared slug, when a shared
page has a title or sidebar position other than the one in `SHARED` in that
script, and when two pages of one SDK have the same position. A concept that
only one SDK needs takes a position after the shared ones, from 14 up. The SDKs
that have not moved to this layout are listed there as well, so that the list
shrinks as they move. When a page moves, add the redirect from its old address
to the concept page, with the method's anchor where the old page was one method.

## Tested examples

Every runnable SurrealQL example is a test. Each one starts with a `/**[test] ... */` config comment, and the language-test runner in the SurrealDB repository, built with its `docs` feature, reads the pages and runs every `surql` block that has one. The site strips the comment, so a reader never sees it, and the raw `.md` endpoints strip it too.

A block is a test when its language is `surql`, it is not marked `notest`, and its title does not mark it as output. A signature such as `math::abs(number) -> number` goes in a ```` ```syntax ```` fence, which is never a test.

The config states the result of every statement, as `[[test.results]]` entries in the order the statements run. The page states results in the ways described under **Showing output**: an adjacent `Output` or `Expected output` fence gives the value of the last statement, `Error output` says that it fails (or fails to parse, when the output starts with `Parse error`), and a `//-` line gives the value of the statement above it. A qualified title such as `Example output` or `Possible output` is not compared. A statement the page says nothing about is expected to succeed, as `error = false`.

```surql
/**[test]

[[test.results]]
error = false

[[test.results]]
value = "[{ id: person:tobie, name: 'Tobie' }]"

*/
CREATE person:tobie SET name = 'Tobie';
SELECT * FROM person;
```

The result is written twice, once for the reader and once for the runner, and `bun run check:doc-tests` keeps the two in step. It fails when a test block has no config, and when a config expects a different value from the one its page shows. It compares values without regard to layout, so a value laid out over several lines in an `Output` fence matches the same value on one line in the config, and a generated record key matches any other. A config can also check a result in a way the page cannot show, such as `match = "$result.len() = 3"` for a result whose order varies, and the script leaves those alone.

For a new example, write the example and its `Output` fence or `//-` lines, then run `bun run check:doc-tests --fix`, which writes a config from them. When an example changes, change its result in both places. When the script reports a disagreement on an example you did not touch, run the example: either the page or the config is out of date, and only running it tells you which. A block whose code calls `eval::` needs `[env.capabilities]` with `allow-eval-query = true`, which `--fix` adds.

#### TypeScript and JavaScript examples

The examples on the JavaScript SDK pages are checked as well. `bun run check:js-snippets` compiles each `ts`, `tsx`, `js` and `javascript` block as a module of its own against the types of the `docs-js-sdk` dependency, an alias of the release that the SDK pages call the latest. A block may use `db` without declaring it, and only the errors that point at the API are reported: a missing export or property, an argument of the wrong type, and the wrong number of arguments. CI runs it as a warning on the blocks that a change touches, and `--all` checks every block. A block that cannot compile on its own, such as one that is meant to be broken, takes `notest` in its info string (```` ```ts notest ````). When the SDK has a new release, bump `docs-js-sdk` and run the check with `--all`.

#### Python examples

The examples on the Python SDK pages are checked as well. `bun run check:python-snippets` places each `python` block inside an `async def`, so that a top-level `await` is valid, gives it a `db` that is a WebSocket connection of the SDK, and type-checks all of them with Pyright against the version pinned in `scripts/python-snippets/requirements.txt`. It reports a method, attribute or `from surrealdb import` name that the SDK does not have, an argument of the wrong type, a call with the wrong arguments, and Python that does not parse. It does not report a query result that has not been narrowed, a value that may be `None`, or a name that a fragment never defined. CI runs it as a warning on the blocks that a change touches, and `--all` checks every block. A signature such as `db.relate(from_, edge, to, data=...)` is not an example, so it takes `notest` in its info string (```` ```python title="Syntax" notest ````), as does a block that cannot run on its own, such as old code in a migration guide. When the SDK has a new release, change the pin and run the check with `--all`.

#### Go and Rust examples

The examples on the Go and Rust SDK pages are checked as well, with the compiler of each language. `bun run check:go-snippets` builds each `go` block as a package against the release pinned in `scripts/go-snippets/go.mod`, and `bun run check:rust-snippets` runs `cargo check` on each `rust` block against the release pinned in `scripts/rust-snippets/Cargo.toml`. A fragment that has no `package` line or no `fn main` is wrapped so that its statements and `await` are valid, and only the errors that point at the API are reported: a name, method or field the SDK does not have, the wrong number of arguments, or code that does not parse. A name that a fragment never declared is not reported. CI does not run them, because each needs a toolchain that the other checks do not. With `--remind` each only warns that a change touched an example on its pages or the SDK version it is pinned to, and the warning names the command to run locally. Run the one that matches the pages you changed and, after a change of the pinned version, run it with `--all`. They warn and never fail, and they report only the blocks that the change touched. A signature goes in a block titled `Syntax`, which is skipped, and a block that cannot compile on its own, such as old code in a migration guide, takes `notest` in its info string (```` ```rust notest ````). The first Rust run builds the SDK, which takes a few minutes. When an SDK has a new release, change the pin and run the check with `--all`.

#### PHP examples

The examples on the PHP SDK pages are checked as well. `bun run check:php-snippets` runs PHPStan on each `php` block against the release pinned in `scripts/php-snippets/composer.json`, in the `composer:2` Docker image. Each block is placed inside a function that takes a `Surreal $db`, and the `use` lines of the page's other blocks are added, because the examples have no opening tag and their imports may sit in another block. Only the errors that point at the API are reported: a class of the SDK that does not exist, a method, property or constant that a class does not have, an argument that is unknown or of the wrong type, the wrong number of arguments, and PHP that does not parse. An undefined variable, a placeholder class such as `MySerializer`, and a generic type that the SDK does not declare as covariant are not reported. CI does not run it, because it needs Docker. With `--remind` it only warns that a change touched an example on those pages or the pinned SDK version, and the warning names the command to run locally. Run it after you change an example and, after a change of the pinned version, with `--all`. It warns and never fails, and it reports only the blocks that the change touched. A signature goes in a block titled `Syntax`, `Constructor`, `Factories`, `Methods` or `Properties`, which is skipped, and a block that cannot run on its own, such as v1 code in a migration guide, takes `notest` in its info string (```` ```php notest ````). When the SDK has a new release, change the pin, run `composer update` in `scripts/php-snippets`, and run the check with `--all`.

### `<DemoEmbed>`

```mdx
<DemoEmbed title="Who decides here?" height={820} pages={[{ "label": "Who decides here?", "src": "/docs/showcase/who-decides/who-decides.html" }]} />
```

`<DemoEmbed>` shows a page from `public/` in a frame, with one tab for each
entry in `pages`. Markdown strips a raw `<iframe>`, so this is the only way to
embed one. A showcase demo keeps its files in `public/showcase/<name>/`.

The raw `.md` endpoints turn an embed into an "Interactive view" link for each entry in `pages`, because a frame has no text for an agent to read. A link under one of the `DOCUMENT_PREFIXES` in `src/utils/document-links.ts` keeps its address, with no `.md` added, so a new folder of embedded pages is listed there as well.

Two mistakes break an embed on surrealdb.com while it still works in
`bun run dev`:

- **A page named `index.html`.** Vercel serves `/docs/x/index.html` as `/docs/x`
  with no trailing slash, so a relative `fetch("data.json")` asks for
  `/docs/data.json`. Name the page after what it shows, as in `who-decides.html`.
- **An inline `<script>`.** The Content-Security-Policy that surrealdb.com sends
  has no `'unsafe-inline'` in `script-src`, so the browser blocks the script,
  and a Vercel preview can still look correct. Put the script in its own `.js`
  file. Inline styles are allowed.

#### A SurrealDB engine in the page

`public/showcase/who-decides/engine.wasm` is the unmodified binary of
`@surrealdb/wasm-native` 3.3.4, about 14 MB. It loads only with the wasm-bindgen
glue code built for that exact version, and that glue is bundled into
`who-decides.js` with the demo's interface, so another page cannot load the file
on its own. A new demo that runs SurrealDB in the browser installs
`@surrealdb/wasm` and `@surrealdb/wasm-native` and bundles its own copy.

When a second demo needs the engine, move the engine to one shared folder, such
as `public/showcase/engine/`, with its glue as a separate module, and load it
from there in both demos instead of committing a second 14 MB copy. Updating the
shared engine to a new SurrealDB release then changes every demo that uses it,
so open each of them afterwards.

## Diagrams

Explanatory diagrams come in two kinds. A figure designed by hand, in the Figma file `mcdcK62LxTlRHgolqxqLhf`, is exported as a light and dark WebP pair and added with `bun run diagrams:import NAME light.webp dark.webp --figma FILE LIGHT_NODE DARK_NODE`; its manifest entry has a `design` in place of a `figure` and no file in `scripts/diagrams/figures` draws it, so `diagrams:render` never overwrites it. A figure drawn by code is a figure in `scripts/diagrams/figures/*.ts`, built from the shared theme and SVG helpers in `scripts/diagrams/lib.ts`, and `bun run diagrams:render [name]` turns it into a light and dark WebP pair in `src/assets/img/diagrams/`. A page shows a figure with the usual pair:

```mdx
<img src="~/assets/img/diagrams/light/NAME-light.webp" darkSrc="~/assets/img/diagrams/NAME.webp" alt="..." />
```

A figure draws the page's own example, with the values that example actually produces, so that the picture and the code beside it say the same thing. Run the example before drawing it: in November 2026 doing so found a `FOR UPDATE` example that did not prevent write skew, `MAXDEPTH` record counts that were nearly three times too high, and an operator precedence table that put `??` near the top instead of at the bottom. Where a figure cannot use real data, it says that its data is illustrative.

The alt text states what the figure shows in full sentences. The raw `.md` endpoints serve only the alt text, so an agent reading one gets nothing else from the image.

Skip minor integration pages, such as the AI framework and data tooling pages under `build/integrations/`. A figure there is costly to keep correct for the few readers it serves.

### Keeping figures accurate

Every figure file exports `verified`, and the manifest entry of a designed figure carries the same record. It says what its figures were checked against and when: a release, a source commit, or the page's own example. A figure can override it with its own `verified`. `bun run diagrams:render` and `bun run diagrams:import` record each figure in `scripts/diagrams/manifest.json`, with a fingerprint of every page section that shows it, and also writes the same provenance into each WebP as XMP.

`bun run diagrams:check` compares the sections as they are now with the fingerprints in the manifest, and lists every figure whose section has changed, every figure added to or removed from a page, and every figure with no `verified` record. The check cannot tell whether a figure is now wrong, only that the text it was drawn to match is different, so the next step is to look:

- If the figure no longer matches, fix the figure file, update its `verified`, and render it again. A designed figure has no file to fix: ask the designer to change the frame, export it again, and run `diagrams:import NAME light.webp dark.webp`, which keeps its recorded design and `verified` record.
- If it still matches, run `bun run diagrams:check --accept NAME` to record the current sections.

Run the check before finishing any task that changed content, as the commands at the top of this file say. Also run it after a release, alongside reading the `verified` records: a change to the code a figure depends on, such as a SurrealDB default or an Agent Memory threshold, does not change any page, so the check cannot see it, and the `verified` record says which release or source to check again.

### Figures in SurrealDB University

A University lesson on www.surrealdb.com can show a docs figure without a copy of its code or its images. List the figure in `scripts/diagrams/shared.json` with the www files that show it, and run `bun run diagrams:share`, which `diagrams:render` also runs. That copies the pair to `public/diagrams/`, where it has a fixed address the lesson uses:

```mdx
<img src="/docs/diagrams/NAME-light.webp" darkSrc="/docs/diagrams/NAME.webp" alt="..." />
```

The images under `src/assets` get a hashed name in every build, so they cannot be linked from another site. www accepts a `/docs/diagrams/` address in `src/content/course-*` only, and its `validate-images.ts` fails the build on one anywhere else. Docs figures skip the website's design review, so they stay out of the rest of the website.

A shared figure changes in the lessons as soon as the docs deploy, so a change to one is a change to those lessons too. `bun run diagrams:check` reports a public copy that differs from the rendered image, and, when a clone of www.surrealdb.com is at `~/www.surrealdb.com` or `WWW_REPO`, a listed lesson that does not show the figure and a lesson that shows one without being listed. Before changing a shared figure, read the lessons `shared.json` names for it. A new shared figure must be deployed in the docs before a www preview or deploy can show it, so merge the docs change first.

## Screenshots

A screenshot goes out of date when the interface it shows changes, and that interface lives in another repository. `scripts/screenshots/manifest.json` maps each screenshot, as a path under `src/assets/img`, to the Studio source files that render the screen, and records the Studio commit the screenshot matches. `bun run screenshots:check` lists every screenshot whose source files have changed on Studio's main branch since that commit, with the commits that changed them.

The check reads a local clone of surrealdb/studio at `~/studio`, or at `STUDIO_REPO`, and does not fetch it, so run `git -C ~/studio fetch` first. As with diagrams, it cannot tell whether a change is visible: retake the screenshot, or run `bun run screenshots:check --accept NAME` to record it as matching the current UI. Each entry's `capture` says how to retake it: `scripted` with the capture script, `sign-in` with the capture script and a signed-in SurrealDB Cloud session, or `manual` by hand. Add an entry for a new Studio screenshot when you add the image, and see `--unmapped` for those that still have none.

`bun run screenshots:capture` retakes every screenshot whose entry has a `shot`: the path within the organisation, any steps to reach the screen, and the element to crop to. It drives Chrome with its own profile in `generated/screenshots/`, which git ignores. Run it once with `--sign-in`, sign in in the window it opens, open the organisation the screenshots should show, and close the window. Later runs reuse that session without a window. Screenshots are taken in dark mode at twice the pixel density. The script hides announcements, tips and open menus rather than clicking them away, and it refuses to save a screenshot in which an email address is visible, so the signed-in account does not appear in the docs. After retaking a screenshot, check it, update the alt text if the screen changed, and accept it with `screenshots:check --accept`.

## Data loading and rendering

A doc page group's `+data.ts` is a single call:

```ts
export default async function data(context: PageContext) {
    return resolveDataFromCollection(context, "operate/instances");
}
```

`resolveDataFromCollection` (`src/utils/data.ts`):

1. Strips the URL prefix (the optional third argument, defaulting to the
   collection id) to get the slug, then looks up `getCollectionEntry(id, slug)`.
2. On a miss, 301s to the folder's first child when the path names a folder with
   no page of its own (`resolveFolderLanding`), which is the page the sidebar
   already points at. Every other miss throws a 404, so a page that has really
   moved belongs in `redirects.ts`, where the destination is stated rather than
   guessed at.
3. Sets the page `title` and `description` through `useConfig`. The title is
   `{page} | {SDK or section} | SurrealDB Docs`, built by `documentTitle` in
   `src/utils/page-title.ts`. An SDK reference page always names its SDK
   ("Table | JavaScript SDK | SurrealDB Docs"), because every SDK tree has the
   same page names. Any other qualifier is dropped when the title would run
   past 60 characters, unless that would give two pages one title, and two
   pages that still share one add the folder they sit in. No two pages share
   a title, and a new page needs nothing extra to keep it that way. The meta
   description is cut back to whole sentences past 160 characters
   (`metaDescription` in `src/utils/meta.ts`).
4. Builds the sidebar with `buildNavigation(id, prefix)`.
5. Parses the markdown with `resolveMarkdown(entry.content)`.
6. Walks each path prefix looking for a `<prefix>/__category` entry to build
   breadcrumbs; a folder without `__category.json` is skipped.

It returns `{ content, headings, navigation, contentPath, breadcrumbs, title, description }`.

`+Page.tsx` is identical in every group:
`export { DocMarkdown as default } from "~/components/DocMarkdown";`. `DocMarkdown`
renders `content` through `@surrealdb/ui`'s `MarkdownViewer` with `jsxMode="render"`
and the components from `registerMarkdownComponents`.

Labs listing: `getLabItems()` in `src/utils/collections.ts`, which merges `src/data/labs.json` with `src/data/labs-blog.json`, newest first. See [Labs](#labs).

Markdown pipeline (`resolveMarkdown` in `src/utils/markdown.tsx`) returns
`{ content, headings }`:

1. `stripLeadingH1` - the rendered heading comes from frontmatter `title`.
2. Strip leading language-test block comments out of fenced code.
3. `wrapOutputPairs` - wrap a code fence and the `title="Output"` fence below it in
   `<CodeWithOutput>` so the pair renders as one block. Render-only:
   `composeRawMarkdown` shares steps 1 and 2 but not this one, so the `.md`
   endpoints keep the two fences separate.
4. `inlineSynopsisCommands` - move `<Synopsis>` bodies into the `command` attribute.
5. `injectIconScope` - quote `icon={{ … }}` keys and resolve icon identifiers to URLs.
6. `parseMarkdownTree` and `extractHeadings` (both from `@surrealdb/ui`) for the page aside.

Sidebar: `buildNavigation` in `src/utils/navigation.ts` builds sections from
`getCollectionTree(id)`. The root folder becomes the first section, each top-level
subfolder becomes its own section (with the `icon` from its `__category.json`), and
deeper folders become links with children. A folder with no entry of its own takes
its first child's href. `hidden: true` removes an entry from the menu while the
page stays built and reachable by URL.

Prerendering is off (`prerender: false` in `src/pages/+config.ts`), so every
request is served by the SSR function and the `+onBeforePrerenderStart.ts` files
are inert. Sitemap URLs come from `+sitemapUrls.ts` instead
(`collectionSitemapUrls` in `src/utils/sitemap.ts`, which filters `__category`
entries) - add one for every new page group.

### Page dates

Each page's date is the committer date of the newest commit that added or
changed its source file. `scripts/generate-last-modified.mjs` reads them from
git during `prebuild` into `generated/last-modified.json`, because a server has
no git history to ask at request time. They appear as the sitemap's
`<lastmod>`, the "Last updated" line beside "Edit page", `dateModified` in the
page's `TechArticle` JSON-LD, `article:modified_time`, and `last_modified` in
the frontmatter of the page's markdown rendering. A page without a known date
leaves it out of all of these rather than showing a wrong one.

Vercel clones with `--depth=10` and CI checks out one commit. In a shallow
history the oldest commit appears to add every file, so the script first
fetches the rest of the history, commits and trees only, which takes about a
second. If that fails, a file whose newest commit is the shallow boundary gets
no date, and every other file keeps its real one. `bun run dev` does not run
`prebuild`, so run `bun run generate:last-modified` to see dates locally.

## Markdown for agents

Four things advertise the markdown rendering, and they are easy to break one at
a time:

| What                                                      | Where                                                   |
| --------------------------------------------------------- | ------------------------------------------------------- |
| `<link rel="describedby">` and `rel="llms-txt"`           | `src/pages/+Head.tsx`                                   |
| `Link:` header on every response                          | the `app.use("*")` middleware in `src/pages/+server.ts` |
| `> Full SurrealDB documentation index: …` atop each `.md` | `withIndexPointer` in `src/utils/collections.ts`        |
| The index itself                                          | `public/llms.txt`                                       |

The first three exist because the fourth is useless to an agent that never
learns it is there.

A page's markdown rendering opens with YAML frontmatter, before the index
pointer: `title`, `description`, `canonical_url`, the `sdk` an SDK reference
page documents (with `sdk_version` when its registry reports a release for that
tree) or the `section` any other page sits in, `surrealdb_version` (the major
version the docs describe) and `last_modified`. It is added in
`composePageMarkdown` in `src/pages/+server.ts` with `withFrontmatter`, so the
`.md` URLs, content negotiation and the agent guides all carry it, and the
corpus files, which repeat every page, do not. Content negotiation, `.md` URLs, `x-markdown-tokens` and
`llms-full.txt` were all shipped and none of them was announced, so a trace of
Claude Code looking for our authentication docs read rendering-heavy HTML for
602k tokens and 25 steps (September 2026).

`llms.txt` lists **every** page. It used to cap depth, which quietly excluded
568 of 1,013 pages, so the index described 44% of the documentation with nothing
to say which 44%. Descriptions are the part that flexes: `generate-llms-txt.mjs`
spends them shallowest-first out of what is left under `SIZE_BUDGET`. Do not
reintroduce a rule that drops pages - a page missing from the index is invisible
in a way a page missing its description is not.

The budget is a real constraint, not a formality. About 90 characters of URL and
title per page is the floor, and at the current page count the floor alone is
past the ceiling, so no page carries a description. If the file needs to get
smaller, the lever is fewer pages or shorter URLs, not a shorter preamble.

Two sections follow the preamble. **Version notes for agents** names the current
release, read from the newest stable tag in `public/cli-history/data.json`, and
lists the SurrealQL changes between major versions that the upgrade guides in
`build/migrating/from-old-surrealdb-versions` document. Its prose is the
script's `VERSION_NOTES`: when an upgrade guide is added or a major version
ships, update it from the guide, and say nothing there that the guide does not.

**Documentation bundles** lists the corpus split by section and SDK, served at
`/docs/llms-full/<slug>.txt` from `src/pages/+server.ts`. `llms-full.txt`
holds every page, about 2.4 million tokens, which no agent can read in one go,
so the bundles are what an agent should fetch. The bundles and the paths they
hold are `src/utils/llms-bundles.ts`, which the server and the generator both
read, so the index lists the bundles the server answers; a page belongs to the
first bundle whose prefix matches its path, and the last bundle catches the
rest. The token counts in the index are estimated from the source, within a few
per cent, and each response states its exact size in `x-markdown-tokens`. A
bundle slug is part of an address agents are given, so keep it when its
section moves and change the prefixes instead.

### Agent guides

`https://surrealdb.com/llms/guides/<slug>` serves a documentation page as markdown
under a short, stable address to hand a coding agent, such as
`python-migration-2x-to-3x`. The map from slug to page is
`src/utils/agent-guides.ts`, and the route in `src/pages/+server.ts` answers at
`/docs/llms/guides/<slug>`. The address outside `/docs` needs a rewrite of
`/llms/guides/*` to this project in the `vercel.ts` of www.surrealdb.com. With that
rule in place, a new guide is a change to this repo alone. A slug is quoted in
prompts and release notes: when its page moves, change the path in the map and keep
the slug.

## Related lessons and posts

A page can end with a box linking to SurrealDB University lessons and blog posts
on the same subject, and the page's `.md` ends with the same links. The pairs
live in `src/data/related.json`, which `bun run generate:related` rebuilds and
which is committed, so every new pair shows up in a pull request diff. A page
with no pair shows no box.

The script scores each docs page against each `##` section of every lesson and
post with TF-IDF, and keeps pairs at 0.28 or above. Scoring whole items paired
pages with long book chapters that only shared vocabulary, so sections are what
make the score mean something, and the link goes to the matched section's
anchor. The threshold came from reading sampled pairs per score band; lower it
only after doing the same.

- **A wrong pair** goes in `exclude` in `src/data/related-overrides.json`, as
  `["/docs/page/path", "/learn/or/blog/path"]`, rather than into the scoring.
- **Blog posts from before 3.0.0** are left out, because most show syntax that
  has since changed. Add a post's slug to `includePosts` once it has been
  checked against the current version.
- Lessons and posts are cached in `generated/related-sources`. Run with
  `RELATED_REFRESH=1` when regenerating for a commit, so the file reflects what
  is published.

## Labs

`/docs/labs` lists projects, tutorials, videos and talks, with a search and filters by stage, format, topic and language. Its entries are maintained in the [awesome-surreal](https://github.com/surrealdb/awesome-surreal) repository, one YAML file per entry in `entries/`, and the same files generate that repository's README, so the README and Labs list the same things. A new entry is a pull request there, not here.

This repository holds a copy in `src/data/labs.json`, which `bun run generate:labs` writes from awesome-surreal's `main` branch and which is committed, so the docs never fetch it at build or request time. Run it after an entry merges there. `AWESOME_SURREAL_REF` reads another branch or a commit, and `AWESOME_SURREAL_DIR` reads a local checkout. The script checks every entry against `labSchema`, so a stage, format, topic or language that `src/utils/labs.ts` does not list fails the import: add the value to `src/utils/labs.ts` first, because the filters are built from that file. An entry marked `labs: false` is in the README only. An entry's `snippet` is a code block that the card and the RSS feed show, highlighted as the first of its `languages` and as plain text when it has none, so keep it short.

A card shows an author photo from `src/assets/img/labs-authors/<avatar>.jpg` (or `.png`) when the entry names an `avatar` and the file exists, and a placeholder otherwise. An entry that gives the author's `github` username and no `avatar` gets the photo from that GitHub profile: `generate:labs` downloads it once, saves it under the username in lowercase, and the photo is committed with `labs.json`, so the site never loads images from GitHub and the CSP needs no change. A photo is not downloaded again, so to replace one, delete the file and run the import again. Check new photos in the diff before committing.

### Blog posts in Labs

The Labs listing also shows the blog's `tutorials` and `engineering` posts. They come from `src/data/labs-blog.json`, which `bun run generate:labs-blog` writes from the public website API and which is committed, so the docs never call the API at runtime. Run it after posts are published. The list endpoint gives authors only as `people:` record IDs, which `src/data/labs-blog-authors.json` maps to the `name`, `role` and `avatar` a card shows. A post is credited to the first of its authors found there, and to SurrealDB when none is. A new author's posts credit SurrealDB until their ID is added, so check the regenerated diff for new IDs. A post that teaches a feature SurrealDB has removed goes in `EXCLUDED_POSTS` in `scripts/generate-labs-blog.mjs`, so that regenerating the file does not bring it back.

## Link graph

`search/schema.surql` carries a `links` relation next to the search tables: one
record per internal link, from the page holding it to the page it points at,
populated by `bun run search:links` (after `search:index`, since the endpoints
are `page` records). It exists to answer findability questions the search index
cannot - which pages nothing links to, and how much effort a reader spends
noticing the cheapest link that reaches them.

Each edge carries the link's `text`, its `kind` (`prose`, `card`, `table`,
`list`), how far into the page it sits (`offset_chars` and `offset_ratio`), and
a `weight` giving the effort to notice it. Two rules were learned the hard way
and are easy to reintroduce:

- **Weigh position for prose only.** The last row of a 32-row methods table sits
  at 97% of the page and is perfectly usable, because a reader there is scanning
  the table already. Penalising it ranks every long reference index as the worst
  page in the docs.
- **Weigh distance, not proportion.** 94% of a 2,400-character page is one
  scroll; 94% of a 124,000-character page is a different problem. The weight
  scales with characters past the first screenful, saturating at 30,000.

A line that is only links and separators (`→ [A] · [B] · [C]`) counts as
navigation rather than prose, and links a component renders rather than the
markdown spelling out - `<AgentPicker />` is the current case - are declared in
`COMPONENT_LINKS` in `search/scripts/links.ts`. Without that, a page whose only
route in is a component-rendered list looks unreachable.

### vike-content-collection APIs

**Used:** `defineCollection`, `getCollection`, `getCollectionEntry`,
`getCollectionTree`, `sortCollection`, `vikeContentCollectionPlugin`

**Not used:**

- `renderEntry` and the package's `extractHeadings` - rendering goes through `@surrealdb/ui`'s `parseMarkdownTree` + `MarkdownViewer`
- `getBreadcrumbs` - breadcrumbs come from `__category` lookups in `resolveDataFromCollection`
- `getAdjacentEntries`
- `getEntryUrl` - URLs come from the page group's URL prefix
