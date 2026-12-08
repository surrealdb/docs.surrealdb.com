// Measures how far each page is from the places a reader starts, over the graph
// `docs-graph:build` wrote. Cost is effort-weighted (see `weigh` in
// `search/scripts/link-extract.ts` and the navigation weights in `build.ts`);
// hops counts clicks along the cheapest route.
//
// Usage: bun run docs-graph:analyse

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { type Graph, HOME } from "./build";

export interface Reach {
    cost: number;
    hops: number;
    /** The page the cheapest route came from, to read the route back. */
    via: string | null;
}

interface Edge {
    to: string;
    weight: number;
}

function adjacency(graph: Graph, useLinks: boolean, useNav: boolean): Map<string, Edge[]> {
    const adj = new Map<string, Edge[]>();
    const add = (from: string, to: string, weight: number) => {
        const list = adj.get(from) ?? [];
        list.push({ to, weight });
        adj.set(from, list);
    };
    if (useLinks) for (const l of graph.links) add(l.from, l.to, l.weight);
    if (useNav) for (const n of graph.nav) add(n.from, n.to, n.weight);
    return adj;
}

/** Dijkstra from one node, counting the edges on the cheapest route as hops. */
export function reachFrom(adj: Map<string, Edge[]>, start: string): Map<string, Reach> {
    const best = new Map<string, Reach>([[start, { cost: 0, hops: 0, via: null }]]);
    const queue: [number, string][] = [[0, start]];
    const done = new Set<string>();

    while (queue.length > 0) {
        queue.sort((a, b) => a[0] - b[0]);
        const [cost, node] = queue.shift() as [number, string];
        if (done.has(node)) continue;
        done.add(node);
        const here = best.get(node) as Reach;

        for (const edge of adj.get(node) ?? []) {
            const next = cost + edge.weight;
            const known = best.get(edge.to);
            if (!known || next < known.cost) {
                best.set(edge.to, { cost: next, hops: here.hops + 1, via: node });
                queue.push([next, edge.to]);
            }
        }
    }

    return best;
}

const median = (xs: number[]) => {
    const sorted = [...xs].sort((a, b) => a - b);
    return sorted.length === 0 ? 0 : (sorted[Math.floor(sorted.length / 2)] as number);
};

async function main() {
    const dir = join(import.meta.dirname, "../../generated/docs-graph");
    const graph = JSON.parse(await readFile(join(dir, "graph.json"), "utf-8")) as Graph;

    const full = reachFrom(adjacency(graph, true, true), HOME);
    const linksOnly = reachFrom(adjacency(graph, true, false), HOME);
    const navOnly = reachFrom(adjacency(graph, false, true), HOME);

    const inbound = new Map<string, number>();
    for (const l of graph.links) inbound.set(l.to, (inbound.get(l.to) ?? 0) + 1);

    const rows = graph.pages.map((p) => ({
        id: p.id,
        group: p.group,
        title: p.title,
        cost: full.get(p.id)?.cost ?? null,
        hops: full.get(p.id)?.hops ?? null,
        linkCost: linksOnly.get(p.id)?.cost ?? null,
        navCost: navOnly.get(p.id)?.cost ?? null,
        inbound: inbound.get(p.id) ?? 0,
    }));

    console.log(`pages ${rows.length}`);
    console.log(
        `reachable from home: all edges ${rows.filter((r) => r.cost !== null).length}, links only ${rows.filter((r) => r.linkCost !== null).length}, navigation only ${rows.filter((r) => r.navCost !== null).length}`,
    );
    console.log(`no inbound link: ${rows.filter((r) => r.inbound === 0).length}`);
    console.log(
        "\ngroup                pages  median cost  median hops  no inbound link  unreachable by links",
    );
    for (const group of graph.groups) {
        const g = rows.filter((r) => r.group === group);
        const costs = g.map((r) => r.cost).filter((c): c is number => c !== null);
        const hops = g.map((r) => r.hops).filter((c): c is number => c !== null);
        console.log(
            `${group.padEnd(20)} ${String(g.length).padStart(5)}  ${median(costs).toFixed(1).padStart(11)}  ${String(median(hops)).padStart(11)}  ${String(g.filter((r) => r.inbound === 0).length).padStart(15)}  ${String(g.filter((r) => r.linkCost === null).length).padStart(20)}`,
        );
    }

    const far = rows
        .filter((r) => r.cost !== null)
        .sort((a, b) => (b.cost as number) - (a.cost as number))
        .slice(0, 12);
    console.log("\nfarthest from home:");
    for (const r of far)
        console.log(
            `  ${(r.cost as number).toFixed(1).padStart(5)}  ${String(r.hops).padStart(2)} hops  ${r.id}`,
        );

    const hubs = [...rows].sort((a, b) => b.inbound - a.inbound).slice(0, 12);
    console.log("\nmost linked to:");
    for (const r of hubs) console.log(`  ${String(r.inbound).padStart(4)}  ${r.id}`);

    await writeFile(join(dir, "reach.json"), JSON.stringify(rows));
}

if (import.meta.main) {
    main().catch((err) => {
        console.error("[FATAL]", err);
        process.exit(1);
    });
}
