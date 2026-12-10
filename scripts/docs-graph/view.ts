// Writes `generated/docs-graph/index.html`: the graph as one self-contained page,
// with the pages placed by their position in the sidebar tree, coloured by
// section, by effort to reach from the docs home, or by the strength of a topic.
//
// Usage: bun run docs-graph:view

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reachFrom } from "./analyse";
import { type Graph, HOME } from "./build";

const dir = join(import.meta.dirname, "../../generated/docs-graph");
const graph = JSON.parse(await readFile(join(dir, "graph.json"), "utf-8")) as Graph;

const adj = new Map<string, { to: string; weight: number }[]>();
for (const edge of [...graph.links, ...graph.nav.map((n) => ({ ...n, kind: n.kind }))]) {
    const list = adj.get(edge.from) ?? [];
    list.push({ to: edge.to, weight: edge.weight });
    adj.set(edge.from, list);
}
const reach = reachFrom(adj, HOME);

const index = new Map(graph.pages.map((p, i) => [p.id, i]));
const inbound = new Map<string, number>();
for (const l of graph.links) inbound.set(l.to, (inbound.get(l.to) ?? 0) + 1);

/** The cheapest route to a page, as page indexes with the folders and top bar between them named. */
function routeTo(id: string): (number | string)[] {
    const steps: (number | string)[] = [];
    for (let at: string | null = id; at; at = reach.get(at)?.via ?? null) {
        const i = index.get(at);
        steps.unshift(
            i ??
                (at === "nav:topbar"
                    ? "Top bar menu"
                    : `Sidebar folder ${at.replace(/^dir:/, "")}`),
        );
    }
    return steps;
}

const pages = graph.pages.map((p) => ({
    url: p.url,
    title: p.title,
    group: graph.groups.indexOf(p.group),
    collection: p.collection,
    folder: p.folder,
    words: p.words,
    inbound: inbound.get(p.id) ?? 0,
    cost: reach.get(p.id)?.cost ?? null,
    hops: reach.get(p.id)?.hops ?? null,
    topics: Object.fromEntries(p.topics.map((t) => [t.topic, t.strength])),
    route: routeTo(p.id),
}));

const links = graph.links.map((l) => [index.get(l.from), index.get(l.to), l.weight] as const);

const data = { pages, groups: graph.groups, topics: graph.topics, links, home: index.get(HOME) };
const template = await readFile(join(import.meta.dirname, "viewer.html"), "utf-8");
await writeFile(
    join(dir, "index.html"),
    template.replace("/*DATA*/null", () => JSON.stringify(data)),
);
console.log(
    `[DG] wrote generated/docs-graph/index.html (${pages.length} pages, ${links.length} links)`,
);
