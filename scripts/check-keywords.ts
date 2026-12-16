/**
 * Lists the SurrealQL keywords of the newest stable release that no page
 * mentions, from `src/data/keyword-history.json`. `bun run
 * generate:keyword-history` writes the data from the engine source.
 *
 * A keyword that a release adds usually means new syntax, so a keyword on no
 * page is the place to look for something undocumented. A page mentions a
 * keyword when the word appears in it in any case, because a page writes
 * `fn::` and `ngram` in lower case as often as `FN` and `NGRAM` in capitals.
 * A keyword that is also a common English word, such as `AS` or `BY`, is found
 * wherever it appears, so a gap among those is not reported.
 *
 * It reports the keywords in the newest release that no page mentions, the
 * newest addition first. A keyword that a release since 3.0 added is the
 * likelier gap; an older one is often an option that has been replaced.
 *
 * It only reports. Usage: bun scripts/check-keywords.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CONTENT = join(ROOT, "src/content");

interface Item {
    name: string;
    ranges: [number, number][];
}

const data = (await Bun.file(join(ROOT, "src/data/keyword-history.json")).json()) as {
    tags: string[];
    items: Item[];
};

function files(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
            ? files(join(dir, entry.name))
            : /\.mdx?$/.test(entry.name)
              ? [join(dir, entry.name)]
              : [],
    );
}

const text = files(CONTENT)
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
const words = new Set((text.match(/\b[A-Za-z][A-Za-z0-9_]*\b/g) ?? []).map((w) => w.toUpperCase()));

const newest = data.tags.length - 1;
const first3 = data.tags.indexOf("v3.0.0");
const current = data.items.filter((item) => item.ranges.some(([, last]) => last === newest));
const missing = current.filter((item) => !words.has(item.name));

console.log(
    `[keywords] ${current.length} keywords in ${data.tags[newest]}, ${missing.length} on no page`,
);

if (missing.length > 0) {
    console.log("\nOn no page, newest addition first:");

    for (const item of [...missing].sort((a, b) => b.ranges[0]![0] - a.ranges[0]![0])) {
        const added = item.ranges[0]![0];

        console.log(
            `  ${item.name}  (${added < first3 ? "before 3.0" : `since ${data.tags[added]}`})`,
        );
    }
}
