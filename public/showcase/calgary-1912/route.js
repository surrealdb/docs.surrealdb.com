// Weighted shortest path over the demo graph. The weights are the same ones the SurrealQL
// queries use, so a route found here has the same cost as the route SurrealDB returns.
export const TABLES = {
    foot: ["walk"],
    streetcar: ["walk", "board", "alight", "ride"],
    bicycle: ["bike"],
    cab: ["cab"],
};
export const WEIGHTS = {
    closest: (e) => e.m,
    fastest: (e) => e.t,
    transfers: (e) => e.c * 30 + e.t,
    flattest: (e) => e.a + e.m / 1000000,
};
export function buildIndex(graph) {
    const adj = new Map();
    for (const [a, b, t, m, asc, c, min] of graph.edges) {
        if (!adj.has(a)) adj.set(a, []);
        adj.get(a).push({ to: b, table: graph.tables[t], m, a: asc, c, t: min });
    }
    return adj;
}
class Heap {
    constructor() { this.h = []; }
    push(k, v) {
        const h = this.h;
        h.push([k, v]);
        let i = h.length - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (h[p][0] <= h[i][0]) break;
            [h[p], h[i]] = [h[i], h[p]];
            i = p;
        }
    }
    pop() {
        const h = this.h;
        const top = h[0], last = h.pop();
        if (h.length) {
            h[0] = last;
            let i = 0;
            for (;;) {
                const l = 2 * i + 1, r = l + 1;
                let s = i;
                if (l < h.length && h[l][0] < h[s][0]) s = l;
                if (r < h.length && h[r][0] < h[s][0]) s = r;
                if (s === i) break;
                [h[s], h[i]] = [h[i], h[s]];
                i = s;
            }
        }
        return top;
    }
    get size() { return this.h.length; }
}
export function route(adj, from, to, set, pref) {
    const allowed = new Set(TABLES[set]);
    const w = WEIGHTS[pref];
    const dist = new Map([[from, 0]]);
    const prev = new Map();
    const heap = new Heap();
    heap.push(0, from);
    while (heap.size) {
        const [d, u] = heap.pop();
        if (d > (dist.get(u) ?? Infinity)) continue;
        if (u === to) break;
        for (const e of adj.get(u) ?? []) {
            if (!allowed.has(e.table)) continue;
            const nd = d + w(e);
            if (nd < (dist.get(e.to) ?? Infinity) - 1e-12) {
                dist.set(e.to, nd);
                prev.set(e.to, [u, e]);
                heap.push(nd, e.to);
            }
        }
    }
    if (!dist.has(to)) return null;
    const path = [to];
    const total = { m: 0, a: 0, c: 0, t: 0 };
    for (let u = to; u !== from; ) {
        const [p, e] = prev.get(u);
        total.m += e.m; total.a += e.a; total.c += e.c; total.t += e.t;
        path.push(p);
        u = p;
    }
    path.reverse();
    return { path, cost: dist.get(to), ...total };
}
