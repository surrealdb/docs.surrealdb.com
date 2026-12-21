/**
 * Parses every SurrealQL example in the docs with a release of SurrealDB from
 * each minor version since 2.0, and compares the first release that parses an
 * example with the version its section names.
 *
 *   bun run check:syntax-since [--all]
 *
 * It runs `surreal db validate`, which only parses, with the `surreal` launcher
 * (`surreal install db@X` puts a release beside the default and `surreal +X db
 * validate` runs it), so a release has to be installed for each version in
 * `RELEASES`. A parse says whether the syntax exists in a release, not whether
 * the statement behaves the same there.
 *
 * It reports:
 *
 * - examples that the newest release does not parse, which are wrong for the
 *   current release unless they are marked `notest`;
 * - examples under Reference whose first release that parses is after 3.0, and
 *   whose section carries no `<Since>` badge or "From SurrealDB" sentence that
 *   names a version. Learn pages describe the latest release only and are not
 *   checked for markers.
 *
 * It only reports. `--all` lists every example in each group, where the default
 * lists the first 15.
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CONTENT = join(ROOT, "src/content");

/** The newest patch release of each minor version since 2.0. */
const RELEASES = [
    "2.0.5",
    "2.1.9",
    "2.2.8",
    "2.3.10",
    "2.4.1",
    "2.5.0",
    "2.6.5",
    "2.7.0",
    "3.0.5",
    "3.1.6",
    "3.2.7",
    "3.3.5",
    "4.0.2",
    "4.1.0",
];

const OUTPUT_TITLE = /^(?:.*\boutput\b.*|(?:Response|Result)\b.*)$/i;

interface Example {
    id: number;
    file: string;
    line: number;
    heading: string;
    section: string;
    /** The text of the page before its first `##` heading. */
    intro: string;
    code: string;
    parses: boolean[];
    /** The release cannot parse it without a feature that `validate` cannot switch on. */
    skipped?: boolean;
}

function pages(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
            ? pages(join(dir, entry.name))
            : /\.mdx?$/.test(entry.name)
              ? [join(dir, entry.name)]
              : [],
    );
}

/** The `surql` examples of a page that are tests, with the section each sits in. */
function examples(file: string, first: number): Example[] {
    const lines = readFileSync(file, "utf8").split("\n");
    const found: Example[] = [];
    const sectionAt = lines.findIndex((l) => /^##\s/.test(l));
    const firstSection = sectionAt < 0 ? lines.length : sectionAt;
    let heading = "";
    let sectionStart = 0;
    let open: { info: string; start: number; body: string[] } | undefined;

    lines.forEach((text, index) => {
        if (open) {
            if (/^\s*```\s*$/.test(text)) {
                const words = open.info.trim().split(/\s+/);
                const title = /\btitle="([^"]*)"/.exec(open.info)?.[1];
                const isTest =
                    words[0] === "surql" &&
                    !/parsing-error\s*=\s*true/.test(open.body.join("\n")) &&
                    !words.includes("notest") &&
                    !(title !== undefined && OUTPUT_TITLE.test(title));

                if (isTest) {
                    found.push({
                        id: first + found.length,
                        file,
                        line: open.start + 1,
                        heading,
                        section: lines.slice(sectionStart, open.start).join("\n"),
                        intro: lines.slice(0, firstSection).join("\n"),
                        code: open.body.join("\n"),
                        parses: [],
                    });
                }

                open = undefined;
            } else {
                open.body.push(text);
            }

            return;
        }

        const fence = /^\s*```(\S.*)$/.exec(text);

        if (fence) {
            open = { info: fence[1] as string, start: index, body: [] };
            return;
        }

        if (/^#{2,4}\s/.test(text)) {
            heading = text.replace(/^#+\s*/, "").replace(/\s*\{#.*$/, "");
            if (/^##\s/.test(text)) sectionStart = index;
        }
    });

    return found;
}

const all: Example[] = [];

for (const file of pages(CONTENT).sort()) {
    all.push(...examples(file, all.length));
}

const dir = mkdtempSync(join(tmpdir(), "syntax-since-"));

try {
    const samples = join(dir, "examples");

    mkdirSync(samples);

    for (const example of all) {
        writeFileSync(join(samples, `${String(example.id).padStart(5, "0")}.surql`), example.code);
    }

    const files = all.map((e) => join(samples, `${String(e.id).padStart(5, "0")}.surql`));

    // An older release stops at the first example that fails, so each example
    // gets a run of its own, a few at a time.
    async function parses(
        release: string,
        file: string,
        attempt = 1,
    ): Promise<boolean | "skipped"> {
        const run = Bun.spawn(["surreal", `+${release}`, "db", "validate", file], {
            stderr: "pipe",
            stdout: "pipe",
        });
        const [stdout, stderr] = await Promise.all([
            new Response(run.stdout).text(),
            new Response(run.stderr).text(),
        ]);
        const out = `${stdout}\n${stderr}`;

        await run.exited;

        if (/: OK\b/.test(out)) return true;
        if (/extensions are not enabled/.test(out)) return "skipped";
        if (/: KO\b|failed to validate|Parse error/.test(out)) return false;

        // Some older releases crash while exiting, now and then, before they report.
        if (attempt < 4) return parses(release, file, attempt + 1);

        throw new Error(`${release}: no verdict for ${file}: ${out.trim().slice(-300)}`);
    }

    for (const release of RELEASES) {
        const verdicts: (boolean | "skipped")[] = new Array(all.length);
        let next = 0;

        await Promise.all(
            Array.from({ length: 8 }, async () => {
                while (next < all.length) {
                    const at = next++;

                    verdicts[at] = await parses(release, files[at] as string);
                }
            }),
        );

        all.forEach((example, at) => {
            if (verdicts[at] === "skipped") example.skipped = true;

            example.parses.push(verdicts[at] === true);
        });
        console.log(`[syntax] ${release}: ${verdicts.filter(Boolean).length} parse`);
    }
} finally {
    rmSync(dir, { recursive: true, force: true });
}

const showAll = process.argv.includes("--all");
const newest = RELEASES.length - 1;
const where = (e: Example) => `${relative(ROOT, e.file)}:${e.line}`;

function list(title: string, items: string[]) {
    console.log(`\n${title}: ${items.length}`);

    for (const item of showAll ? items : items.slice(0, 15)) console.log(`  ${item}`);

    if (!showAll && items.length > 15) console.log(`  ... ${items.length - 15} more (--all)`);
}

console.log(
    `\n[syntax] ${all.length} examples, ${RELEASES.length} releases, ${all.filter((e) => e.skipped).length} skipped because they need extensions`,
);

list(
    `Not parsed by ${RELEASES[newest]}`,
    all.filter((e) => !e.skipped && !e.parses[newest]).map((e) => `${where(e)}  (${e.heading})`),
);

const MARKER = /<Since\b[^>]*\bv="v?([\d.]+|Latest)"|\bFrom SurrealDB (\d+(?:\.\d+)*|Latest)/;
const late = all.filter((e) => {
    if (e.skipped || !relative(CONTENT, e.file).startsWith("reference/")) return false;

    const first = e.parses.indexOf(true);

    return first > RELEASES.indexOf("3.0.5") && !MARKER.test(e.section) && !MARKER.test(e.intro);
});

list(
    "Reference examples that first parse after 3.0 under a section with no version marker",
    late.map(
        (e) => `${where(e)}  first parsed by ${RELEASES[e.parses.indexOf(true)]}  (${e.heading})`,
    ),
);
