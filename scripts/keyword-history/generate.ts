/**
 * Regenerates `src/data/keyword-history.json`: every SurrealQL keyword that the
 * parser recognised in each stable release since 2.0.
 *
 *   bun run generate:keyword-history
 *
 * Reads a local clone of surrealdb/surrealdb, at ~/surrealdb or SURREALDB_REPO,
 * with git only, as `generate:function-history` does. Fetch its tags first
 * (`git -C ~/surrealdb fetch --tags`).
 *
 * The keyword table has lived in several places: `core/src/syn/token/keyword.rs`
 * in early 2.x, under `crates/core/` or `sdb/` in later 2.x releases, under `surrealdb/` in 3.0 to 3.2, `surrealdb/syn/src/token/keyword.rs`
 * in 3.3, and `surrealdb/parser-next/src/kw.rs` from 4.0. Each entry is a
 * name and the quoted keyword, as `Access = "ACCESS"` or `Access => "ACCESS"`.
 * A new keyword in a release usually means new syntax, so the history says
 * which releases to read for what to document.
 */
import { join } from "node:path";
import { git, ranges, releaseTags } from "../lib/surrealdb-releases";

const ROOT = join(import.meta.dir, "../..");
const OUT = join(ROOT, "src/data/keyword-history.json");
const FIRST_MAJOR = 2;

const FILES = [
    "surrealdb/parser-next/src/kw.rs",
    "surrealdb/syn/src/token/keyword.rs",
    "surrealdb/core/src/syn/token/keyword.rs",
    "core/src/syn/token/keyword.rs",
    "crates/core/src/syn/token/keyword.rs",
    "sdb/src/syn/token/keyword.rs",
];

/** The keywords of the table at a tag, in upper case. */
function keywords(tag: string): Set<string> {
    for (const file of FILES) {
        let text = "";

        try {
            text = git("show", `${tag}:${file}`);
        } catch {
            continue;
        }

        const found = new Set(
            [...text.matchAll(/^\s*\w+\s*=>?\s*"([A-Z0-9_]+)"\s*,/gm)].map((m) => m[1] as string),
        );

        if (found.size > 0) return found;
    }

    throw new Error(`${tag}: no keyword table found; the extractor needs a new path`);
}

const tags = releaseTags(FIRST_MAJOR);
const present = new Map<string, boolean[]>();

tags.forEach((tag, index) => {
    const found = keywords(tag);

    for (const name of found) {
        const flags = present.get(name) ?? tags.map(() => false);

        flags[index] = true;
        present.set(name, flags);
    }

    console.log(`[kw] ${tag}: ${found.size} keywords`);
});

const data = {
    note: "Each item is a keyword from the parser's keyword table at the release tags listed, as [first, last] tag indices.",
    tags,
    items: [...present]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, flags]) => ({ name, ranges: ranges(flags) })),
};

await Bun.write(OUT, `${JSON.stringify(data, null, 1)}\n`);
console.log(`[kw] ${data.items.length} keywords across ${tags.length} releases -> ${OUT}`);
