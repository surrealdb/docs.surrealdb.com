/**
 * Lists the sidebar sections whose heading and first link say the same thing,
 * such as an "Agent setup" heading above an "Agent setup" link.
 *
 * It rebuilds the sections the way `buildNavigation` in `src/utils/navigation.ts`
 * does, from the content files, so it needs no dev server. It reports and never
 * fails.
 *
 * A pair is `exact` when the two titles match once case and punctuation are
 * ignored, and `near` when they use the same words after a rough stem ("Get
 * started" and "Getting started"). Each pair also says whether the
 * first link is the folder's own landing page (`index`), which is the case a
 * clickable heading would absorb, or an ordinary page.
 *
 * Usage:
 *   bun scripts/check-nav-titles.ts          every section with a matching first link
 *   bun scripts/check-nav-titles.ts --all    also list sections with no match
 *   bun scripts/check-nav-titles.ts --json   the matches as JSON
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTENT_DIR, frontmatter, readCollections } from "./lib/docs-pages.mjs";

const ROOT = join(import.meta.dir, "..");
const all = process.argv.includes("--all");
const json = process.argv.includes("--json");

interface Link {
    title: string;
    path: string;
    position: number;
    /** The folder's own landing page rather than a page or a child folder. */
    landing: boolean;
}

interface Section {
    /** A collection's own section, or a top-level folder with an icon. */
    kind: "root" | "folder";
    collection: string;
    folder: string;
    heading: string;
    links: Link[];
}

function category(dir: string): {
    title?: string;
    position?: number;
    icon?: string;
    hidden?: boolean;
} {
    const file = join(dir, "__category.json");
    if (!existsSync(file)) return {};

    try {
        return JSON.parse(readFileSync(file, "utf8"));
    } catch {
        return {};
    }
}

function pageFile(dir: string, name: string): string | undefined {
    for (const ext of [".mdx", ".md"]) {
        const file = join(dir, `${name}${ext}`);
        if (existsSync(file)) return file;
    }
    return undefined;
}

function entries(dir: string) {
    const names = readdirSync(dir).sort();
    const folders = names.filter((n) => !n.includes(".") && existsSync(join(dir, n, ".")));
    const files = names.filter(
        (n) => /\.mdx?$/.test(n) && !n.startsWith("index.") && !n.startsWith("__category"),
    );
    return { folders, files };
}

function isDir(path: string): boolean {
    try {
        return readdirSync(path) !== undefined;
    } catch {
        return false;
    }
}

/** Mirrors `collectLinks`: a folder's children, without the folder's own page. */
function collectLinks(dir: string): Link[] {
    const links: Link[] = [];
    const { folders, files } = entries(dir);

    for (const name of [...folders.filter((f) => isDir(join(dir, f))), ...files]) {
        const full = join(dir, name);

        if (isDir(full)) {
            const cat = category(full);
            if (cat.hidden === true) continue;

            const index = pageFile(full, "index");
            const meta = index ? frontmatter(index) : {};

            links.push({
                title: cat.title ?? meta.title ?? name,
                path: full,
                position: cat.position ?? 0,
                landing: false,
            });
        } else {
            const meta = frontmatter(full);
            if (meta.hidden === "true") continue;

            links.push({
                title: meta.title ?? name.replace(/\.mdx?$/, ""),
                path: full,
                position: Number(meta.position ?? 0),
                landing: false,
            });
        }
    }

    return links;
}

function sections(collection: string): Section[] {
    const root = join(CONTENT_DIR, collection);
    const rootCategory = category(root);
    if (rootCategory.hidden === true) return [];

    const found: Section[] = [];
    const rootIndex = pageFile(root, "index");
    const rootLinks = collectLinks(root).filter((link) => {
        // Top-level folders with an icon become sections of their own.
        return !(isDir(link.path) && category(link.path).icon);
    });

    if (rootIndex) {
        const meta = frontmatter(rootIndex);
        rootLinks.push({
            title: meta.title ?? "",
            path: rootIndex,
            position: Number(meta.position ?? 0),
            landing: true,
        });
    }

    found.push({
        kind: "root",
        collection,
        folder: collection,
        heading: rootCategory.title ?? "Overview",
        links: rootLinks.sort((a, b) => a.position - b.position),
    });

    for (const name of entries(root).folders) {
        const dir = join(root, name);
        if (!isDir(dir)) continue;

        const cat = category(dir);
        if (cat.hidden === true || !cat.icon) continue;

        const links = collectLinks(dir);
        const index = pageFile(dir, "index");

        if (index) {
            const meta = frontmatter(index);
            links.push({
                title: meta.title ?? name,
                path: index,
                position: Number(meta.position ?? 0),
                landing: true,
            });
        }

        found.push({
            kind: "folder",
            collection,
            folder: `${collection}/${name}`,
            heading: cat.title ?? name,
            links: links.sort((a, b) => a.position - b.position),
        });
    }

    return found;
}

const words = (title: string) =>
    title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

const squash = (title: string) => words(title).join(" ");

/** A rough stem, enough to treat "get" and "getting" or "start" and "started" alike. */
function stem(word: string): string {
    return word
        .replace(/(ing|ed|es|s)$/, "")
        .replace(/(.)\1$/, "$1")
        .replace(/e$/, "");
}

function relation(heading: string, title: string): "exact" | "near" | undefined {
    if (squash(heading) === squash(title)) return "exact";

    const a = [...new Set(words(heading).map(stem))].sort().join(" ");
    const b = [...new Set(words(title).map(stem))].sort().join(" ");

    return a !== "" && a === b ? "near" : undefined;
}

interface Match {
    kind: "root" | "folder";
    folder: string;
    heading: string;
    link: string;
    relation: "exact" | "near" | "none";
    landing: boolean;
    position: number;
    file: string;
}

const matches: Match[] = [];
let total = 0;

for (const collection of readCollections().keys()) {
    if (!existsSync(join(ROOT, CONTENT_DIR, collection))) continue;

    for (const section of sections(collection)) {
        total++;

        const first = section.links[0];
        if (!first) continue;

        const rel = relation(section.heading, first.title) ?? "none";

        if (rel === "none" && !all) continue;

        matches.push({
            kind: section.kind,
            folder: section.folder,
            heading: section.heading,
            link: first.title,
            relation: rel,
            landing: first.landing,
            position: section.links.length,
            file: first.path.replace(`${CONTENT_DIR}/`, ""),
        });
    }
}

if (json) {
    console.log(JSON.stringify(matches, null, 2));
    process.exit(0);
}

const hit = matches.filter((m) => m.relation !== "none");
// `buildNavigation` already relabels a collection's own landing page "Overview"
// when its title matches the heading exactly, so only the rest is left to fix.
const handled = hit.filter((m) => m.kind === "root" && m.landing && m.relation === "exact");
const open = hit.filter((m) => !handled.includes(m));
const folders = open.filter((m) => m.kind === "folder");
const roots = open.filter((m) => m.kind === "root");

console.log(
    `${total} sidebar sections checked, ${hit.length} repeat their heading in the first link.\n`,
);
console.log(`  ${handled.length} already show as "Overview" (collection root, exact match)`);
console.log(`  ${open.length} still show the repeat:`);
console.log(`    ${folders.length} top-level folder sections (the "Agent setup" case)`);
console.log(`    ${roots.length} collection root sections (the "Get started" case)\n`);

function print(title: string, list: Match[]) {
    console.log(`${title} (${list.length})`);
    for (const m of list) {
        const kind = m.landing ? "landing" : "page";
        console.log(`  ${m.relation.padEnd(5)} ${kind.padEnd(7)} ${m.heading}  ->  ${m.link}`);
        console.log(`        ${m.file}, ${m.position} links`);
    }
    console.log();
}

print("Top-level folder sections", folders);
print("Collection root sections", roots);
if (all) print("Already handled", handled);
