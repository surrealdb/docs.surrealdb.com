/**
 * Generates the page of functions and constants by version from
 * `src/data/function-history.json`.
 *
 *   bun run generate:function-page
 *
 * The data is read from the repository, so the page needs no clone of the
 * engine and CI regenerates it to check it is up to date. `bun run
 * generate:function-history` writes the data after a release.
 *
 * Each function is linked to the heading that documents it on a function page,
 * and is left unlinked when no heading names it.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import GithubSlugger from "github-slugger";

const ROOT = join(import.meta.dir, "../..");
const DATA = join(ROOT, "src/data/function-history.json");
const FUNCTIONS = join(ROOT, "src/content/reference/query-language/functions/database-functions");
const EMBED = join(ROOT, "public/function-history/data.json");
const PAGE = join(ROOT, "src/content/reference/server/functions-by-version.mdx");

interface Item {
    name: string;
    kind: "function" | "constant";
    ranges: [number, number][];
}

interface Raw extends Item {
    formerly?: string;
}

const data = JSON.parse(readFileSync(DATA, "utf8")) as {
    before: { tags: string[]; items: Item[] };
    tags: string[];
    items: Raw[];
};

// The releases before 3.0 come first, so one list of tags holds every release
// and an index says how old a path is.
const offset = data.before.tags.length;
const tags = [...data.before.tags, ...data.tags];
const newest = tags.length - 1;
const first = (tags[0] as string).slice(1);
const last = (tags[newest] as string).slice(1);

const merged = new Map<string, Item>();

for (const item of data.before.items) merged.set(item.name, { ...item, ranges: [...item.ranges] });

for (const item of data.items) {
    const shifted = item.ranges.map(([a, b]) => [a + offset, b + offset] as [number, number]);
    const known = merged.get(item.name);
    const ranges = known ? [...known.ranges, ...shifted] : shifted;
    const joined: [number, number][] = [];

    for (const range of ranges) {
        const end = joined.at(-1);

        if (end && end[1] + 1 >= range[0]) end[1] = Math.max(end[1], range[1]);
        else joined.push([...range]);
    }

    merged.set(item.name, { name: item.name, kind: item.kind, ranges: joined });
}

/**
 * Paths that another path answers to. Each one is documented on its function
 * page as an alias or as the path before a rename, and a release accepts it for
 * as long as it accepts the path it names. They are left out of the table and
 * the lists, and are mentioned once at the end of the page.
 */
const ALIASES = new Map([
    ["array::every", "array::all"],
    ["array::some", "array::any"],
    ["array::includes", "array::any"],
    ["array::index_of", "array::find_index"],
    ["rand::uuid::v7", "rand::uuid"],
    ["record::table", "record::tb"],
    ["meta::id", "record::id"],
    ["meta::tb", "record::tb"],
    ["math::inf", "math::infinity"],
    ["math::neg_inf", "math::neg_infinity"],
]);

for (const [alias, target] of ALIASES) {
    if (!merged.has(alias) || !merged.has(target)) {
        throw new Error(`The alias ${alias} or its target ${target} is not in the data`);
    }
}

const aliases = [...ALIASES.keys()].map((name) => merged.get(name) as Item);
const items = [...merged.values()].filter((item) => !ALIASES.has(item.name));

/** The heading that documents each path, as a link into its function page. */
const HEADING = /^#{2,6}\s+`([A-Za-z_]\w*(?:::\w+)+)\(?[^`]*`/;
const links = new Map<string, string>();

for (const file of readdirSync(FUNCTIONS).filter((name) => name.endsWith(".mdx"))) {
    const namespace = basename(file, ".mdx");
    const text = readFileSync(join(FUNCTIONS, file), "utf8").replace(/^---[\s\S]*?\n---\n/, "");
    const slugger = new GithubSlugger();
    let fenced = false;
    let title = true;

    for (const line of text.split("\n")) {
        if (/^\s*```/.test(line)) fenced = !fenced;

        if (fenced || !/^#{1,6}\s/.test(line)) continue;

        // The page's own title is not rendered as a heading, so it is not counted.
        if (title && /^# /.test(line)) {
            title = false;
            continue;
        }

        title = false;

        const explicit = /\{#([\w-]+)\}\s*$/.exec(line)?.[1];
        const heading = line.replace(/^#+\s*/, "").replace(/\s*\{#[\w-]+\}\s*$/, "");
        const id = explicit ?? slugger.slug(heading.replace(/`/g, ""));
        const named = HEADING.exec(line)?.[1]?.toLowerCase();
        const method = /^#{2,6}\s+`\.(\w+)\(/.exec(line)?.[1];
        const path = named ?? (method ? `${namespace}::${method}` : undefined);

        if (path && !links.has(path)) {
            links.set(
                path,
                `/docs/reference/query-language/functions/database-functions/${namespace}#${id}`,
            );
        }
    }
}

const label = (item: Item) => {
    const code = `\`${item.name}\``;
    const link = links.get(item.name);

    return link ? `[${code}](${link})` : code;
};

const live = (item: Item) => item.ranges.at(-1)?.[1] === newest;
const addedAt = (item: Item) => item.ranges[0]?.[0] ?? 0;
const removedAt = (item: Item) => (item.ranges.at(-1)?.[1] ?? 0) + 1;

const added = new Map<number, Item[]>();
const removed = new Map<number, Item[]>();

for (const item of items) {
    if (addedAt(item) > 0) added.set(addedAt(item), [...(added.get(addedAt(item)) ?? []), item]);
    if (!live(item)) removed.set(removedAt(item), [...(removed.get(removedAt(item)) ?? []), item]);
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const release = (index: number) => (tags[index] as string).slice(1);
const baseline = items.filter((item) => addedAt(item) === 0);
const constants = (list: Item[]) => list.filter((item) => item.kind === "constant").length;
const changed = [...new Set([...added.keys(), ...removed.keys()])].sort((a, b) => b - a);
const sorted = (list: Item[]) => [...list].sort((a, b) => a.name.localeCompare(b.name));

const out: string[] = [];

out.push(`---
title: Functions and constants by version
description: Which built-in functions and constants each SurrealDB release added or removed, from ${first} to ${last}, with a link to the page that documents each one.
position: 9
---

This page lists the built-in functions and constants that each stable release from ${first} to ${last} added or removed, so that a client library or a tool can tell which releases know a path such as \`array::add\`. It is generated from the source of each release: the table of paths that the parser uses to resolve a name from 3.0.0, and the list of functions that the engine runs before it. A path that was in ${first} is listed as present from the start, and nothing here says when it was added before that.

The methods of a value, such as \`.len()\`, are not in the lists. A path that 3.0.0 renamed is listed under its new name, and counts as present in the earlier releases under its old one. The [2.x to 3.x upgrade guide](/docs/operate/backups-and-upgrades/2x-to-3x) lists the old and new names.

## All functions and constants

The table has a row for each path, and its bars show the release lines that had it. Choose **In ${first}** to see the baseline, or **Added since ${first}** to see what came later. A path in orange is a constant, and a struck-through name is one that ${last} no longer has. The paths that answer to another path are listed under [Aliases](#aliases) instead.

<DemoEmbed title="Functions and constants by version" height={780} pages={[{ "label": "Functions and constants", "src": "/docs/function-history/history" }]} />

## Releases at a glance

${count(baseline.length, "path")} (${count(constants(baseline), "constant")}) were in ${first}. Each release that changed the table is listed here, newest first.

| Release | Added | Removed |
| --- | --- | --- |
${changed
    .map((index) => {
        const a = added.get(index)?.length ?? 0;
        const r = removed.get(index)?.length ?? 0;

        return `| ${release(index)} | ${a || ""} | ${r || ""} |`;
    })
    .join("\n")}

## Added in each release
`);

for (const index of changed.filter((i) => added.has(i))) {
    const list = sorted(added.get(index) as Item[]);

    out.push(`### ${release(index)}

${list.map(label).join(", ")}
`);
}

out.push(`## Removed

A removed path fails to parse with \`Invalid function/constant path\` from the release that removed it.

| Release | Paths |
| --- | --- |
${changed
    .filter((i) => removed.has(i))
    .map(
        (i) =>
            `| ${release(i)} | ${sorted(removed.get(i) as Item[])
                .map(label)
                .join(", ")} |`,
    )
    .join("\n")}
`);

const aliasFirst = aliases.map((item) => item.ranges[0]?.[0] ?? 0);
const earliest = Math.min(...aliasFirst);
const later = aliases.filter((item) => (item.ranges[0]?.[0] ?? 0) > earliest);
const sentence = (item: Item) => {
    const target = merged.get(ALIASES.get(item.name) as string) as Item;
    const from = target.ranges[0]?.[0] ?? 0;

    // A path that is newer than the alias was the alias's own name before it.
    return `\`${item.name}\` for \`${target.name}\`${from > (item.ranges[0]?.[0] ?? 0) ? ` (from ${release(from)})` : ""}`;
};
const everyRelease = aliases.every((item) => (item.ranges.at(-1)?.[1] ?? 0) === newest);

out.push(`## Aliases

${count(aliases.length, "path")} answer to another path and are left out of the table: ${aliases.map(sentence).join(", ")}. ${
    everyRelease
        ? `${later.length === 0 ? "Every" : "Each"} release since ${release(earliest)} accepts them`
        : "They are listed on the function pages"
}${
    later.length
        ? `, except ${later.map((item) => `\`${item.name}\``).join(" and ")}, which date from ${[...new Set(later.map((item) => release(item.ranges[0]?.[0] ?? 0)))].join(" and ")}`
        : ""
}.
`);

writeFileSync(PAGE, out.join("\n"));

// The table on the page reads this file, so it holds every path with its link.
writeFileSync(
    EMBED,
    `${JSON.stringify({
        tags: tags.map((tag) => tag.slice(1)),
        items: sorted(items).map((item) => ({
            name: item.name,
            group: item.name.includes("::") ? item.name.split("::")[0] : "(no namespace)",
            kind: item.kind,
            ...(links.has(item.name) ? { link: links.get(item.name) } : {}),
            ranges: item.ranges,
        })),
    })}\n`,
);
console.log(
    `[functions] ${items.length} paths, ${changed.length} releases with changes -> ${PAGE}`,
);
