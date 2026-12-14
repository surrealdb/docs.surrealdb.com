// Builds the docs graph: every page and section, the links between pages, the
// sidebar and top-bar navigation as edges, and a strength for each topic a
// section covers. Writes `generated/docs-graph/graph.json` and a SurrealQL
// dataset, `generated/docs-graph/dataset.surql`, that loads the same graph.
//
// Nothing here needs a database, an embedding service or a network: the graph
// comes from the content tree, and topic strengths come from scoring each
// section against the vocabulary in `topics.ts`.
//
// Usage: bun run docs-graph:build

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import {
    buildSlug,
    buildUrl,
    CONTENT_DIR,
    crawl,
    discoverCollections,
    walkMarkdown,
} from "../../search/scripts/crawler";
import { extract, weigh } from "../../search/scripts/link-extract";
import type { CrawledPage, CrawledSection } from "../../search/src/types";
import { COLLECTION_TOPIC, TOPICS } from "./topics";

export type Group =
    | "Get started"
    | "Learn"
    | "Integrate"
    | "Operate"
    | "SurrealQL"
    | "SDK reference"
    | "Tools reference"
    | "Agent Memory"
    | "Libraries";

export const GROUPS: Group[] = [
    "Get started",
    "Learn",
    "Integrate",
    "Operate",
    "SurrealQL",
    "SDK reference",
    "Tools reference",
    "Agent Memory",
    "Libraries",
];

export interface GraphPage {
    id: string;
    url: string;
    title: string;
    collection: string;
    group: Group;
    /** Folder path inside the collection, "" for the collection root. */
    folder: string;
    words: number;
    topics: { topic: string; strength: number }[];
}

export interface GraphSection {
    id: string;
    page: string;
    anchor: string;
    title: string;
    words: number;
    topics: { topic: string; strength: number }[];
}

export interface GraphLink {
    from: string;
    to: string;
    kind: string;
    weight: number;
    anchor?: string;
}

export interface NavEdge {
    from: string;
    to: string;
    kind: "down" | "up" | "topbar-in" | "topbar-out";
    weight: number;
}

export interface Graph {
    builtAt: string;
    groups: Group[];
    topics: { id: string; label: string }[];
    pages: GraphPage[];
    sections: GraphSection[];
    links: GraphLink[];
    nav: NavEdge[];
    /** Virtual nodes the navigation passes through: folders with no page of their own, and the top bar. */
    virtual: { id: string; label: string }[];
}

export const TOPBAR = "nav:topbar";
export const HOME = "index:index";

/** Cost of one click down a sidebar level, and of going back up one. */
const DOWN = 2;
const UP = 1.5;
const TOPBAR_IN = 1;
const TOPBAR_OUT = 2;

function groupOf(collection: string): Group {
    if (collection === "index") return "Get started";
    if (collection.startsWith("learn/")) return "Learn";
    if (collection.startsWith("integrate/")) return "Integrate";
    if (collection.startsWith("operate/")) return "Operate";
    if (collection.startsWith("agent-memory")) return "Agent Memory";
    if (collection === "libraries") return "Libraries";
    if (collection === "reference/query-language") return "SurrealQL";
    if (["reference/cli", "reference/protocols", "reference/studio"].includes(collection))
        return "Tools reference";
    return "SDK reference";
}

// ──────────────────────────────────────────────────────────
// Topic scoring
// ──────────────────────────────────────────────────────────

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const TERM_PATTERNS = TOPICS.map((topic) => ({
    id: topic.id,
    terms: topic.terms.map((term) => ({
        term,
        pattern: /^[\w\s.#+-]+$/.test(term)
            ? new RegExp(`(?<![\\w])${escapeRegExp(term)}(?![\\w])`, "gi")
            : new RegExp(escapeRegExp(term), "gi"),
    })),
}));

interface Scorable {
    collection?: string;
    title: string;
    breadcrumb: string;
    content: string;
}

/** Raw hit counts per term for one section, with the title and breadcrumb counted heavily. */
function termCounts(item: Scorable): Map<string, number> {
    const counts = new Map<string, number>();
    const weighted: [string, number][] = [
        [item.title, 4],
        [item.breadcrumb, 3],
        [item.content, 1],
    ];

    for (const topic of TERM_PATTERNS) {
        for (const { term, pattern } of topic.terms) {
            let total = 0;
            for (const [text, weight] of weighted) {
                pattern.lastIndex = 0;
                total += (text.match(pattern)?.length ?? 0) * weight;
            }
            if (total > 0) counts.set(`${topic.id}\u0000${term}`, total);
        }
    }

    // The collection a page sits in is evidence too: an SDK's reference pages share
    // their method names with every other SDK, and only their location says which is which.
    const hinted = item.collection ? COLLECTION_TOPIC[item.collection] : undefined;
    if (hinted) counts.set(`${hinted}\u0000collection`, 12);

    return counts;
}

/**
 * Turns term counts into shares of the section's topic evidence. Each term
 * counts by `tf / (tf + 2)`, so one word repeated many times does not outweigh
 * several different words, and by its inverse document frequency, so a term
 * that appears everywhere ("example", "function") says little.
 */
function scoreTopics(
    counts: Map<string, number>,
    idf: Map<string, number>,
): { topic: string; strength: number }[] {
    const raw = new Map<string, number>();

    for (const [key, tf] of counts) {
        const [topic] = key.split("\u0000") as [string];
        raw.set(topic, (raw.get(topic) ?? 0) + (idf.get(key) ?? 1) * (tf / (tf + 2)));
    }

    const total = [...raw.values()].reduce((a, b) => a + b, 0);
    if (total === 0) return [];

    return [...raw]
        .map(([topic, score]) => ({ topic, strength: score / total }))
        .filter((t) => t.strength >= 0.1)
        .sort((a, b) => b.strength - a.strength)
        .slice(0, 4)
        .map((t) => ({ topic: t.topic, strength: Number(t.strength.toFixed(2)) }));
}

function words(text: string): number {
    return text.split(/\s+/).filter(Boolean).length;
}

// ──────────────────────────────────────────────────────────
// Navigation
// ──────────────────────────────────────────────────────────

/** Every internal address in the top bar, which is one hover and one click from any page. */
async function topBarHrefs(): Promise<string[]> {
    const source = await readFile(
        join(import.meta.dirname, "../../src/components/Layout/nav.ts"),
        "utf-8",
    );
    const hrefs = new Set<string>();
    for (const match of source.matchAll(/href:\s*"(\/docs[^"#]*)"/g)) {
        hrefs.add((match[1] ?? "").replace(/\/$/, ""));
    }
    return [...hrefs];
}

function buildNav(
    pages: GraphPage[],
    idByUrl: Map<string, string>,
    topBar: string[],
): { nav: NavEdge[]; virtual: { id: string; label: string }[] } {
    const nav: NavEdge[] = [];
    const virtual: { id: string; label: string }[] = [{ id: TOPBAR, label: "Top bar" }];
    const virtualIds = new Set<string>([TOPBAR]);
    const pageIdByFolder = new Map<string, string>();

    // A folder with an index page is that page: the sidebar entry is a link.
    for (const page of pages) {
        const slug = page.id.slice(page.collection.length + 1);
        if (slug === "index") pageIdByFolder.set(`${page.collection}|`, page.id);
        else if (
            page.url.endsWith(`/${slug}`) &&
            pages.some((p) => p.collection === page.collection && p.folder === slug)
        ) {
            pageIdByFolder.set(`${page.collection}|${slug}`, page.id);
        }
    }

    const nodeForFolder = (collection: string, folder: string): string => {
        const key = `${collection}|${folder}`;
        const existing = pageIdByFolder.get(key);
        if (existing) return existing;
        const id = `dir:${collection}${folder ? `/${folder}` : ""}`;
        if (!virtualIds.has(id)) {
            virtualIds.add(id);
            virtual.push({ id, label: folder || collection });
        }
        return id;
    };

    const edge = (a: string, b: string) => {
        if (a === b) return;
        nav.push({ from: a, to: b, kind: "down", weight: DOWN });
        nav.push({ from: b, to: a, kind: "up", weight: UP });
    };

    const parentFolder = (folder: string) =>
        folder.includes("/") ? folder.slice(0, folder.lastIndexOf("/")) : "";

    // Each page hangs from its folder. A folder's own page is skipped as its own child.
    const seenFolders = new Set<string>();
    for (const page of pages) {
        const slug = page.id.slice(page.collection.length + 1);
        const isFolderPage =
            pageIdByFolder.get(`${page.collection}|${slug === "index" ? "" : slug}`) === page.id;
        const childFolder = isFolderPage ? (slug === "index" ? "" : slug) : page.folder;
        const parent = isFolderPage
            ? slug === "index"
                ? null
                : nodeForFolder(page.collection, parentFolder(slug))
            : nodeForFolder(page.collection, page.folder);

        if (parent && parent !== page.id) edge(parent, page.id);

        // Make sure every ancestor folder is joined to its own parent.
        let folder = childFolder;
        while (folder && !seenFolders.has(`${page.collection}|${folder}`)) {
            seenFolders.add(`${page.collection}|${folder}`);
            edge(
                nodeForFolder(page.collection, parentFolder(folder)),
                nodeForFolder(page.collection, folder),
            );
            folder = parentFolder(folder);
        }
    }

    for (const page of pages)
        nav.push({ from: page.id, to: TOPBAR, kind: "topbar-in", weight: TOPBAR_IN });
    for (const virtualNode of virtual) {
        if (virtualNode.id !== TOPBAR)
            nav.push({ from: virtualNode.id, to: TOPBAR, kind: "topbar-in", weight: TOPBAR_IN });
    }
    for (const href of topBar) {
        const id = idByUrl.get(href);
        if (id) nav.push({ from: TOPBAR, to: id, kind: "topbar-out", weight: TOPBAR_OUT });
    }

    return { nav, virtual };
}

// ──────────────────────────────────────────────────────────
// Build
// ──────────────────────────────────────────────────────────

async function build(): Promise<Graph> {
    const pages: GraphPage[] = [];
    const sections: GraphSection[] = [];
    const pageTexts = new Map<string, Scorable[]>();
    const sectionScorables: { section: GraphSection; scorable: Scorable }[] = [];
    const pageById = new Map<string, GraphPage>();

    for await (const entry of crawl()) {
        if (entry.kind === "page") {
            const page = entry as CrawledPage;
            const slug = page.id.slice(page.collection.length + 1);
            const folder =
                slug === "index"
                    ? ""
                    : slug.includes("/")
                      ? slug.slice(0, slug.lastIndexOf("/"))
                      : "";
            const graphPage: GraphPage = {
                id: page.id,
                url: page.url.replace(/\/$/, ""),
                title: page.title,
                collection: page.collection,
                group: groupOf(page.collection),
                folder,
                words: words(page.content),
                topics: [],
            };
            pages.push(graphPage);
            pageById.set(page.id, graphPage);
            pageTexts.set(page.id, [
                {
                    collection: page.collection,
                    title: page.title,
                    breadcrumb: page.breadcrumb,
                    content: page.description,
                },
            ]);
        } else {
            const section = entry as CrawledSection;
            const graphSection: GraphSection = {
                id: section.id,
                page: section.pageId,
                anchor: section.anchor,
                title: section.title,
                words: words(section.content),
                topics: [],
            };
            sections.push(graphSection);
            const scorable = { ...section, collection: pageById.get(section.pageId)?.collection };
            sectionScorables.push({ section: graphSection, scorable });
            pageTexts.get(section.pageId)?.push(scorable);
        }
    }

    // Inverse document frequency of every topic term, over sections.
    const sectionCounts = sectionScorables.map(({ scorable }) => termCounts(scorable));
    const df = new Map<string, number>();
    for (const counts of sectionCounts)
        for (const key of counts.keys()) df.set(key, (df.get(key) ?? 0) + 1);
    const idf = new Map<string, number>();
    for (const [key, n] of df) idf.set(key, Math.log(1 + sectionCounts.length / n));

    sectionScorables.forEach(({ section }, i) => {
        section.topics = scoreTopics(sectionCounts[i] ?? new Map(), idf);
    });

    // A page's strength for a topic is the word-weighted mean of its sections', so a long
    // section about events outweighs a one-line mention, and the title and description
    // count as a section of their own.
    for (const page of pages) {
        const parts = pageTexts.get(page.id) ?? [];
        const sums = new Map<string, number>();
        let totalWeight = 0;
        for (const part of parts) {
            const scored =
                "anchor" in part
                    ? sectionScorables.find((s) => s.scorable === part)?.section.topics
                    : undefined;
            const topics = scored ?? scoreTopics(termCounts(part), idf);
            const weight = "anchor" in part ? Math.max(words((part as Scorable).content), 20) : 60;
            totalWeight += weight;
            for (const t of topics)
                sums.set(t.topic, (sums.get(t.topic) ?? 0) + t.strength * weight);
        }
        page.topics = [...sums]
            .map(([topic, sum]) => ({
                topic,
                strength: Number((sum / (totalWeight || 1)).toFixed(2)),
            }))
            .filter((t) => t.strength >= 0.1)
            .sort((a, b) => b.strength - a.strength)
            .slice(0, 4);
    }

    // Links between pages, read from the source for the offset and kind.
    const idByUrl = new Map(pages.map((p) => [p.url, p.id]));
    const links: GraphLink[] = [];
    for (const collection of await discoverCollections()) {
        const collectionDir = join(CONTENT_DIR, collection);
        for await (const filePath of walkMarkdown(collectionDir)) {
            const slug = buildSlug(filePath, collectionDir);
            const fromId = `${collection}:${slug || "index"}`;
            if (!pageById.has(fromId)) continue;
            const { content } = matter(await readFile(filePath, "utf-8"));
            for (const link of extract(content)) {
                const toId = idByUrl.get(link.toUrl);
                if (!toId || toId === fromId) continue;
                links.push({
                    from: fromId,
                    to: toId,
                    kind: link.kind,
                    weight: weigh(link.kind, link.offsetChars),
                    anchor: link.anchor,
                });
            }
        }
    }
    void buildUrl;

    const { nav, virtual } = buildNav(pages, idByUrl, await topBarHrefs());

    return {
        builtAt: new Date().toISOString(),
        groups: GROUPS,
        topics: TOPICS.map((t) => ({ id: t.id, label: t.label })),
        pages,
        sections,
        links,
        nav,
        virtual,
    };
}

// ──────────────────────────────────────────────────────────
// SurrealQL dataset
// ──────────────────────────────────────────────────────────

const q = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
const rid = (table: string, id: string) => `${table}:\`${id.replace(/`/g, "")}\``;

function toSurql(graph: Graph): string {
    const out: string[] = [
        "OPTION IMPORT;",
        "",
        "-- The SurrealDB docs as a graph: pages, sections, topics, links and navigation.",
        `-- Built ${graph.builtAt}.`,
        "",
        "DEFINE TABLE OVERWRITE page SCHEMALESS;",
        "DEFINE TABLE OVERWRITE section SCHEMALESS;",
        "DEFINE TABLE OVERWRITE topic SCHEMALESS;",
        "DEFINE TABLE OVERWRITE node TYPE ANY;",
        "DEFINE TABLE OVERWRITE links TYPE RELATION SCHEMALESS;",
        "DEFINE TABLE OVERWRITE nav TYPE RELATION SCHEMALESS;",
        "DEFINE TABLE OVERWRITE about TYPE RELATION SCHEMALESS;",
        "",
    ];

    out.push(
        `INSERT INTO topic [${graph.topics.map((t) => `{ id: topic:\`${t.id}\`, label: ${q(t.label)} }`).join(", ")}];`,
        "",
    );

    for (let i = 0; i < graph.pages.length; i += 200) {
        out.push(
            `INSERT INTO page [${graph.pages
                .slice(i, i + 200)
                .map(
                    (p) =>
                        `{ id: ${rid("page", p.id)}, url: ${q(p.url)}, title: ${q(p.title)}, collection: ${q(p.collection)}, group: ${q(p.group)}, words: ${p.words} }`,
                )
                .join(", ")}];`,
        );
    }
    out.push(
        `INSERT INTO page [${graph.virtual.map((v) => `{ id: ${rid("page", v.id)}, title: ${q(v.label)}, virtual: true }`).join(", ")}];`,
        "",
    );

    for (let i = 0; i < graph.sections.length; i += 200) {
        out.push(
            `INSERT INTO section [${graph.sections
                .slice(i, i + 200)
                .map(
                    (s) =>
                        `{ id: ${rid("section", s.id)}, page: ${rid("page", s.page)}, anchor: ${q(s.anchor)}, title: ${q(s.title)}, words: ${s.words} }`,
                )
                .join(", ")}];`,
        );
    }
    out.push("");

    const about = [
        ...graph.pages.flatMap((p) =>
            p.topics.map(
                (t) =>
                    `{ in: ${rid("page", p.id)}, out: topic:\`${t.topic}\`, strength: ${t.strength} }`,
            ),
        ),
        ...graph.sections.flatMap((s) =>
            s.topics.map(
                (t) =>
                    `{ in: ${rid("section", s.id)}, out: topic:\`${t.topic}\`, strength: ${t.strength} }`,
            ),
        ),
    ];
    for (let i = 0; i < about.length; i += 500) {
        out.push(`INSERT RELATION INTO about [${about.slice(i, i + 500).join(", ")}];`);
    }
    out.push("");

    for (let i = 0; i < graph.links.length; i += 500) {
        out.push(
            `INSERT RELATION INTO links [${graph.links
                .slice(i, i + 500)
                .map(
                    (l) =>
                        `{ in: ${rid("page", l.from)}, out: ${rid("page", l.to)}, kind: ${q(l.kind)}, weight: ${l.weight}${l.anchor ? `, anchor: ${q(l.anchor)}` : ""} }`,
                )
                .join(", ")}];`,
        );
    }
    out.push("");

    for (let i = 0; i < graph.nav.length; i += 500) {
        out.push(
            `INSERT RELATION INTO nav [${graph.nav
                .slice(i, i + 500)
                .map(
                    (n) =>
                        `{ in: ${rid("page", n.from)}, out: ${rid("page", n.to)}, kind: ${q(n.kind)}, weight: ${n.weight} }`,
                )
                .join(", ")}];`,
        );
    }
    out.push("");

    return out.join("\n");
}

async function main() {
    const graph = await build();
    const dir = join(import.meta.dirname, "../../generated/docs-graph");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "graph.json"), JSON.stringify(graph));
    await writeFile(join(dir, "dataset.surql"), toSurql(graph));
    console.log(
        `[DG] ${graph.pages.length} pages, ${graph.sections.length} sections, ${graph.links.length} links, ${graph.nav.length} navigation edges, ${graph.virtual.length} virtual nodes`,
    );
}

if (import.meta.main) {
    main().catch((err) => {
        console.error("[FATAL]", err);
        process.exit(1);
    });
}
