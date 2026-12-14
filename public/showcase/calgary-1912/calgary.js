import { buildIndex, route, TABLES as TABLES_JS, WEIGHTS as WEIGHTS_JS } from "./route.js";
const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("map");
const el = (name, attrs, parent = svg, text) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
};
const LINES = {
    eighth: { colour: "#b3261e", name: "8th Avenue", pts: [[-2400, 640], [8000, 640]] },
    centre: { colour: "#1f6f8b", name: "Centre Street", pts: [[0, -3000], [0, 1120]] },
    mount_royal: { colour: "#4d7a1f", name: "Mount Royal", pts: [[-400, 640], [-400, 3000]] },
    bowness: { colour: "#8a5a00", name: "Bowness", pts: [[-1000, 640], [-1000, 320], [-1400, 320], [-9000, 320]] },
    sunnyside: { colour: "#7a3fa0", name: "Sunnyside", pts: [[-600, 640], [-600, -2000]] },
    inglewood: { colour: "#c2410c", name: "Inglewood and Victoria Park", pts: [[100, 640], [100, 1040], [800, 1040]] },
};
const DX = 100, DY = 80;
// text for notable places; directory entries come from Henderson's 1912 directory
const INFO = {
    "place:victoria_park": ["Victoria Park", "The exhibition grounds, with a race track. The first Calgary Stampede was held here in September 1912."],
    "place:cpr_depot": ["Canadian Pacific depot", "The railway station on the Canadian Pacific main line, where trains leave for the coast, for the east and, on a branch, for Edmonton."],
    "place:t_ogden": ["Ogden car shops", "The Canadian Pacific's Alberta repair shops, on a site of over 480 acres, a large employer for the city."],
    "place:t_crescent": ["Crescent Heights", "A residential district north of the Bow River, reached by streetcar over the river."],
    "place:t_bowness": ["Bowness", "A suburb to the west on the south bank of the Bow. Its streetcar line opened on 30 June 1912."],
    "place:t_mount_royal": ["Mount Royal", "A residential district on high ground south-west of the city centre."],
    "place:t_sunalta": ["Sunalta", "A residential district west of the city centre, past the end of the 8th Avenue line."],
    "place:t_sunnyside": ["Sunnyside", "A residential district north of the Bow River, reached by streetcar."],
    "place:centre_bridge": ["Centre Street bridge", "The bridge that carries Centre Street over the Bow River to the north side."],
    "place:alexander_block": ["Alexander Block", "A commercial building listed in the 1912 directory at 186 8th Avenue West."],
    "place:blow_block": ["Blow Block", "A commercial building listed in the 1912 directory at 325 8th Avenue West."],
    "place:bailey_block": ["Bailey Bros. Block", "A commercial building listed in the 1912 directory at 318 8th Avenue East."],
    "place:alberta_loan": ["Alberta Loan building", "The Alberta Loan and Investment Company's building, listed in the 1912 directory at 128 7th Avenue East."],
    "place:cathedral": ["Cathedral of the Redeemer", "A church on 7th Avenue East, listed in the 1912 directory."],
    "place:bethel": ["Scandinavian Bethel", "A church listed in the 1912 directory at 215 6th Avenue West."],
    "place:aull_block": ["Aull Block", "A building listed in the 1912 directory at 203 12th Avenue West."],
    "place:st_john": ["Church of St. John the Evangelist", "A church listed in the 1912 directory at 1423 8th Avenue East, near the end of the 8th Avenue line."],
    "place:riverside": ["Riverside", "A spot beside the river, at the north edge of the grid of numbered avenues."],
};
const CROSS = [-10, -4, -1, 0, 1, 6];
const X0 = -1620, X1 = 1620, Y0 = -170, Y1 = 1290;
const FULL = [-1700, -260, 3400, 1620];
// terrain: flat by the river, a railway flat, then a rise to the south and west
const alt = (x, y) => {
    const north = 1043 + 0.6 * (Math.min(y, 8) - 1);
    const rise = y > 10 ? 4.5 * (y - 10) : y >= 9 ? 1 : 0;
    return north + rise + 0.4 * Math.max(0, -x - 4);
};
const rnd = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
const rgb = (c) => `rgb(${c.join(",")})`;
const ord = (n) => `${n}${[11, 12, 13].includes(n % 100) ? "th" : ["th", "st", "nd", "rd"][n % 10 < 4 ? n % 10 : 0]}`;
// the Elbow, drawn as a curve, and the points along it used to leave river rather than block
const ELBOW = [[1250, 40], [1210, 260], [1130, 480], [1020, 680], [900, 860], [800, 1060], [700, 1300]];
const nearElbow = (x, y, r) => ELBOW.some(([ex, ey]) => Math.hypot(ex - x, ey - y) < r);
const PARKS = [
    { x0: 7, x1: 9, y0: 12, y1: 14, name: "Victoria Park" },
    { x0: -6, x1: -3, y0: 13, y1: 15 },
    { x0: 4, x1: 5, y0: 3, y1: 4 },
];
Promise.all([fetch("calgary-graph.json").then((r) => r.json())]).then(([graph]) => {
    const places = graph.places;
    const adj = buildIndex(graph);
    const platPlace = new Map();
    graph.edges.forEach(([a, b, t]) => graph.tables[t] === "board" && platPlace.set(b, a));
    const posOf = (id) => {
        const pid = platPlace.get(id) ?? id;
        const p = places[pid];
        return p[4] ? [Math.max(X0, Math.min(X1, p[0])), Math.max(Y0, Math.min(Y1, p[1]))] : [p[0], p[1]];
    };
    const nm = (id) => {
        const p = places[id];
        if (p[3]) return p[3];
        const sx = p[0] / DX, ay = p[1] / DY;
        return `${ord(ay)} Avenue and ${sx === 0 ? "Centre Street" : `${ord(Math.abs(sx))} Street ${sx < 0 ? "W" : "E"}`}`;
    };
    // ---- the picture ----
    const defs = el("defs", {});
    const sl = el("linearGradient", { id: "slope", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0.55", "stop-color": "#8a7a4a", "stop-opacity": 0 }, sl);
    el("stop", { offset: "1", "stop-color": "#6b5a2a", "stop-opacity": 0.28 }, sl);
    el("rect", { x: -1700, y: -260, width: 3400, height: 1620, fill: "#dfdcbf" });
    for (let i = 0; i < 90; i++) { // prairie texture
        const r = rnd(i + 7);
        el("ellipse", { cx: -1700 + r() * 3400, cy: 100 + r() * 1260, rx: 40 + r() * 120, ry: 12 + r() * 30, fill: i % 3 ? "#d4d6b0" : "#e6e2c8", opacity: 0.5 });
    }
    el("rect", { x: -1400, y: 80, width: 2800, height: 1120, fill: "#f3eed9" });
    const BOW = "M -1700 -40 C -1350 -150 -1000 40 -650 -30 S -50 -140 380 -40 S 1000 60 1700 -70 L 1700 -260 L -1700 -260 Z";
    el("path", { d: BOW, fill: "#e9dfb8", stroke: "#e9dfb8", "stroke-width": 44 });
    const elbowD = "M " + ELBOW.map((p) => p.join(" ")).join(" L ");
    el("path", { d: elbowD, fill: "none", stroke: "#e9dfb8", "stroke-width": 70, "stroke-linejoin": "round", "stroke-linecap": "round" });
    el("path", { d: BOW, fill: "#86b4cf", stroke: "#6f9fbd", "stroke-width": 6 });
    el("path", { d: elbowD, fill: "none", stroke: "#86b4cf", "stroke-width": 48, "stroke-linejoin": "round", "stroke-linecap": "round" });
    el("text", { x: -1500, y: -100, class: "geo", style: "fill:#3f6f8d" }, svg, "Bow River");
    el("text", { x: 1000, y: 620, class: "geo", transform: "rotate(-70 1000 620)", style: "fill:#3f6f8d" }, svg, "Elbow River");
    const blocks = el("g", {});
    for (let sx = -14; sx < 14; sx++)
        for (let ay = 1; ay < 15; ay++) {
            const x0 = sx * DX + 9, x1 = (sx + 1) * DX - 9;
            let y0 = ay * DY + 9, y1 = (ay + 1) * DY - 9;
            if (ay === 8) y1 = 700 - 6;
            if (ay === 9) y0 = 740 + 6;
            if (nearElbow((x0 + x1) / 2, (y0 + y1) / 2, 62)) continue;
            const cx = (sx + 0.5), cy = ay + 0.5;
            const park = PARKS.find((p) => sx >= p.x0 && sx < p.x1 && ay >= p.y0 && ay < p.y1);
            const h = (alt(cx * DX, cy * DY) - 1043) / 40;
            const base = park ? [186, 214, 160] : mix([236, 229, 205], [214, 198, 156], Math.min(1, h * 1.6));
            el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 5, fill: rgb(base) }, blocks);
            if (park) continue;
            const r = rnd(sx * 97 + ay * 31 + 5);
            const dense = Math.max(0.15, 1 - Math.hypot(sx / 12, (ay - 7) / 9));
            const n = 1 + Math.floor(dense * 5 * r() + dense * 2);
            for (let k = 0; k < n; k++) {
                const bw = 14 + r() * 26, bh = 12 + r() * 20;
                const bx = x0 + 6 + r() * (x1 - x0 - bw - 12), by = y0 + 5 + r() * (y1 - y0 - bh - 10);
                el("rect", { x: bx + 3, y: by + 3, width: bw, height: bh, fill: "#00000022" }, blocks);
                el("rect", { x: bx, y: by, width: bw, height: bh, fill: dense > 0.55 ? "#c9bda0" : "#d6cbb0", stroke: "#b3a784", "stroke-width": 1.2 }, blocks);
            }
        }
    // Victoria Park track
    el("ellipse", { cx: 8 * DX, cy: 13 * DY + 40, rx: 70, ry: 28, fill: "none", stroke: "#a9915e", "stroke-width": 8 });
    el("text", { x: 8 * DX, y: 13 * DY + 100, class: "geo", style: "fill:#4f7a3a", "text-anchor": "middle" }, svg, "Victoria Park");
    // the Canadian Pacific tracks and yard
    el("rect", { x: -1400, y: 690, width: 2800, height: 60, fill: "#cfc5a8" });
    for (const dy of [706, 718, 730, 742]) el("line", { x1: -300, y1: dy - 8, x2: 600, y2: dy - 8, stroke: "#4f4a3e", "stroke-width": 3 });
    el("line", { x1: -1400, y1: 705, x2: 1400, y2: 705, stroke: "#5b564a", "stroke-width": 14, "stroke-dasharray": "3 9" });
    el("line", { x1: -1400, y1: 701, x2: 1400, y2: 701, stroke: "#3d3a31", "stroke-width": 3 });
    el("line", { x1: -1400, y1: 709, x2: 1400, y2: 709, stroke: "#3d3a31", "stroke-width": 3 });
    el("text", { x: 780, y: 686, class: "geo", style: "fill:#6b6249" }, svg, "Canadian Pacific Railway");
    // streets across the tracks and over the Elbow are the places where you can cross
    CROSS.forEach((sx) => el("rect", { x: sx * DX - 8, y: 688, width: 16, height: 64, fill: "#f3eed9", stroke: "#cfc5a8", "stroke-width": 1.5 }));
    for (let sx = -14; sx <= 14; sx++) for (let ay = 1; ay <= 15; ay++) {
        if (ay === 9) continue;
        if (nearElbow(sx * DX, ay * DY, 90)) el("rect", { x: sx * DX - 8, y: ay * DY - 38, width: 16, height: 76, fill: "#f3eed9", stroke: "#cfc5a8", "stroke-width": 1.5 });
    }
    el("rect", { x: -1400, y: 80, width: 2800, height: 1120, fill: "url(#slope)", "pointer-events": "none" });
    // streetcar lines
    const clip = el("clipPath", { id: "c" }, defs);
    el("rect", { x: -1700, y: -260, width: 3400, height: 1620 }, clip);
    const lg = el("g", { "clip-path": "url(#c)" });
    Object.values(LINES).forEach((l) => {
        const pts = l.pts.map((p) => p.join(",")).join(" ");
        el("polyline", { points: pts, fill: "none", stroke: "#fff", "stroke-width": 18, opacity: 0.8 }, lg);
        el("polyline", { points: pts, fill: "none", stroke: l.colour, "stroke-width": 10, opacity: 0.9 }, lg);
    });
    document.getElementById("legend").innerHTML = Object.values(LINES).map((l) => `<div><i style="background:${l.colour}"></i>${l.name}</div>`).join("");
    const routeG = el("g", { "pointer-events": "none" });
    const markersG = el("g", {});
    let ready = false;
    let stops = [], hovered = null, drag2 = null, swallow = 0;
    // ---- places: every junction can be picked ----
    const ids = Object.keys(places);
    const hits = {}, labels = [];
    ids.forEach((id) => {
        const [x, y] = posOf(id);
        const c = el("circle", { cx: x, cy: y, r: 30, class: "hit" });
        c.addEventListener("click", () => { if (!moved) pick(id); });
        c.addEventListener("mouseenter", () => { hovered = id; hint(); });
        c.addEventListener("mouseleave", () => { hovered = null; hint(); });
        hits[id] = c;
    });
    let k = 0;
    ids.filter((id) => places[id][3]).forEach((id) => {
        const p = places[id];
        const [x, y] = posOf(id);
        const dot = el("circle", { cx: x, cy: y, r: 9, fill: "#2b2a26", stroke: "#fff", "stroke-width": 3, "pointer-events": "none" });
        const off = !!p[4];
        const up = !off && k++ % 2 === 0;
        const anchor = off ? (x > 900 ? "end" : x < -900 ? "start" : "middle") : "middle";
        const dx = off ? (x > 900 ? -42 : x < -900 ? 42 : 0) : 0;
        const dy = off ? (y < 100 ? 70 : y > 1000 ? -42 : 10) : up ? -38 : 56;
        const t = el("text", { x: x + dx, y: y + dy, "text-anchor": anchor, class: INFO[id] ? "lbl info" : "lbl" }, svg, p[3] + (off ? " ↗" : ""));
        if (INFO[id]) t.addEventListener("click", () => { if (!moved) togglePopup(id); });
        labels.push({ id, t, dot });
    });
    // ---- information window for a notable place ----
    const popup = document.getElementById("popup");
    let popupId = null;
    function placePopup() {
        if (!popupId) return;
        const r = svg.getBoundingClientRect(), w = svg.parentElement.getBoundingClientRect();
        const [x, y] = posOf(popupId);
        const sx = r.left - w.left + ((x - view[0]) / view[2]) * r.width;
        const sy = r.top - w.top + ((y - view[1]) / view[3]) * r.height;
        popup.style.left = `${Math.max(4, Math.min(w.width - 238, sx - 115))}px`;
        const below = sy < w.height / 2;
        popup.style.top = below ? `${sy + 18}px` : "";
        popup.style.bottom = below ? "" : `${w.height - sy + 18}px`;
    }
    function togglePopup(id) {
        if (popupId === id) { popupId = null; popup.hidden = true; return; }
        popupId = id;
        popup.innerHTML = `<b>${INFO[id][0]}</b>${INFO[id][1]}<br><small>Click to close</small>`;
        popup.hidden = false;
        placePopup();
    }
    popup.addEventListener("click", () => { popupId = null; popup.hidden = true; });
    // ---- view: wheel and buttons zoom, dragging pans ----
    let view = [...FULL], moved = false;
    const apply = () => {
        svg.setAttribute("viewBox", view.join(" "));
        const unit = view[2] / (svg.getBoundingClientRect().width || 800);
        labels.forEach(({ t, dot }) => {
            t.style.fontSize = `${13 * unit}px`;
            t.style.strokeWidth = `${4 * unit}px`;
            dot.setAttribute("r", String(5 * unit));
            dot.setAttribute("stroke-width", String(2 * unit));
        });
        svg.querySelectorAll(".geo").forEach((g) => (g.style.fontSize = `${Math.max(12 * unit, 22)}px`));
        Object.values(hits).forEach((c) => c.setAttribute("r", String(Math.max(11 * unit, 14))));
        declutter();
        placePopup();
        if (typeof draw === "function" && ready) draw();
    };
    const overlap = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    function declutter() {
        const shown = [];
        [...labels].sort((a, b) => Number(stops.includes(b.id)) - Number(stops.includes(a.id))).forEach(({ t }) => {
            t.style.display = "";
            const bb = t.getBBox();
            if (shown.some((s) => overlap(bb, s))) t.style.display = "none";
            else shown.push(bb);
        });
    }
    const zoomAt = (f, cx, cy) => {
        const w = Math.min(FULL[2], Math.max(500, view[2] * f)), h = w * (FULL[3] / FULL[2]);
        view = [cx - ((cx - view[0]) * w) / view[2], cy - ((cy - view[1]) * h) / view[3], w, h];
        apply();
    };
    const toMap = (e) => {
        const r = svg.getBoundingClientRect();
        return [view[0] + ((e.clientX - r.left) / r.width) * view[2], view[1] + ((e.clientY - r.top) / r.height) * view[3]];
    };
    svg.addEventListener("wheel", (e) => { e.preventDefault(); const [cx, cy] = toMap(e); zoomAt(e.deltaY < 0 ? 0.8 : 1.25, cx, cy); }, { passive: false });
    let drag = null;
    svg.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, v: [...view] }; moved = false; });
    window.addEventListener("pointermove", (e) => {
        if (!drag) return;
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) moved = true;
        if (!moved) return;
        const r = svg.getBoundingClientRect();
        view = [drag.v[0] - ((e.clientX - drag.x) / r.width) * view[2], drag.v[1] - ((e.clientY - drag.y) / r.height) * view[3], view[2], view[3]];
        apply();
    });
    window.addEventListener("pointerup", () => { drag = null; setTimeout(() => (moved = false), 0); });
    const mid = () => [view[0] + view[2] / 2, view[1] + view[3] / 2];
    document.getElementById("zin").addEventListener("click", () => zoomAt(0.7, ...mid()));
    document.getElementById("zout").addEventListener("click", () => zoomAt(1.4, ...mid()));
    document.getElementById("zreset").addEventListener("click", () => { view = [...FULL]; apply(); });
    window.addEventListener("resize", apply);
    // ---- stops: a click adds or removes one, dragging moves one ----
    const nodes = ids.map((id) => [id, ...posOf(id)]);
    const nearest = (x, y) => nodes.reduce((best, n) => { const d = Math.hypot(n[1] - x, n[2] - y); return d < best[0] ? [d, n[0]] : best; }, [Infinity, null])[1];
    const MAXSTOPS = 8;
    window.addEventListener("pointermove", (e) => {
        if (!drag2) return;
        if (Math.abs(e.clientX - drag2.x) + Math.abs(e.clientY - drag2.y) > 4) drag2.moved = true;
        if (!drag2.moved) return;
        const [x, y] = toMap(e);
        const id = nearest(x, y);
        if (id !== stops[drag2.i] && !stops.includes(id)) { stops[drag2.i] = id; draw(); }
    });
    window.addEventListener("pointerup", () => {
        if (!drag2) return;
        const d = drag2;
        drag2 = null;
        swallow = Date.now();
        if (!d.moved) { stops.splice(d.i, 1); draw(); }
    });
    function marker(i, id, label, colour, draggable) {
        const [x, y] = posOf(id);
        const u = view[2] / (svg.getBoundingClientRect().width || 800);
        const g = el("g", { class: draggable ? "mk" : "", transform: `translate(${x} ${y}) scale(${u})` }, markersG);
        el("circle", { r: 12, fill: colour, stroke: "#fff", "stroke-width": 3 }, g);
        el("text", { y: 4, "text-anchor": "middle" }, g, label);
        if (draggable) g.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); drag2 = { i, x: e.clientX, y: e.clientY, moved: false }; });
    }
    // ---- choosing and routing ----
    const sel = () => ({ set: document.querySelector("[name=set]:checked").value, pref: document.querySelector("[name=pref]:checked").value, train: document.getElementById("train").checked });
    const out = document.getElementById("result");
    const DEPOT = "place:cpr_depot";
    const TABLES = { foot: "walk", streetcar: "walk, board, alight, ride", bicycle: "bike", cab: "cab" };
    const WEIGHTS = {
        closest: ["$e.metres", "the metres of each step"],
        fastest: ["$e.minutes", "the minutes each step takes, including the wait for a streetcar"],
        transfers: ["$e.changes * 30 + $e.minutes", "30 minutes for each boarding, plus the minutes of the step"],
        flattest: ["$e.ascent + $e.metres / 1000000", "the metres climbed, with the distance as a tie-breaker"],
    };
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    function showQuery(pairs, set, pref) {
        const [w, why] = WEIGHTS[pref];
        document.getElementById("query").innerHTML = pairs.map(([s, d]) => `${esc(s)}.{..+shortest=<mark>${esc(d)}</mark>+weight=(<mark>${esc(w)}</mark>)}(->($e = <mark>${esc(TABLES[set])}</mark>)->?);`).join("\n");
        document.getElementById("qnotes").innerHTML = `<code>+shortest</code> finds the cheapest path to the target. <code>+weight</code> is the cost of one step: ${why}. <code>$e</code> is the relation followed at each step, and the list says which ways of travelling are allowed.${pairs.length > 1 ? " Each leg of the journey is its own query." : ""}`;
    }
    const WNAME = { closest: "metres", fastest: "minutes", transfers: "changes * 30 + minutes", flattest: "ascent + metres / 1000000" };
    // the edge that a route follows between two neighbouring places
    function stepEdge(a, b, set, pref) {
        const ok = new Set(TABLES_JS[set]);
        return (adj.get(a) ?? []).filter((e) => e.to === b && ok.has(e.table)).sort((p, q) => WEIGHTS_JS[pref](p) - WEIGHTS_JS[pref](q))[0];
    }
    function showOutput(legs, set, pref) {
        const box = document.getElementById("outbox");
        if (!legs.length) { document.getElementById("output").innerHTML = "<div class=\"leg\">Add two or more stops to see the steps of the route.</div>"; return; }
        let html = "";
        let total = 0;
        legs.forEach((leg, n) => {
            html += `<div class="leg">${legs.length > 1 ? `Leg ${n + 1}: ` : ""}${esc(nm(leg.from))} to ${esc(nm(leg.to))}</div>`;
            html += `<table><tr><th>$e</th><th>from</th><th>to</th><th>metres</th><th>climb</th><th>minutes</th></tr>`;
            for (let i = 0; i < leg.path.length - 1; i++) {
                const e = stepEdge(leg.path[i], leg.path[i + 1], set, pref);
                html += `<tr><td>${e.table}</td><td>${leg.path[i].replace("place:", "")}</td><td>${leg.path[i + 1].replace("place:", "")}</td><td>${Math.round(e.m)}</td><td>${Math.round(e.a)}</td><td>${e.t.toFixed(1)}</td></tr>`;
            }
            html += `<tr class="sum"><td colspan="3">Leg total</td><td>${Math.round(leg.m)}</td><td>${Math.round(leg.a)}</td><td>${leg.t.toFixed(1)}</td></tr></table>`;
            total += leg.t;
        });
        html += `<div class="leg">The minutes add up to ${total.toFixed(1)}, which is the ${Math.round(total)} min shown. The step weights that the query minimised are <code>${esc(WEIGHTS[pref][0])}</code>.</div>`;
        document.getElementById("output").innerHTML = html;
    }
    function hint() {
        const h = document.getElementById("hover");
        h.textContent = hovered ? nm(hovered) : "";
    }
    function pick(id) {
        if (Date.now() - swallow < 60) return;
        const i = stops.indexOf(id);
        if (i >= 0) stops.splice(i, 1);
        else if (stops.length < MAXSTOPS) stops.push(id);
        draw();
    }
    function draw() {
        routeG.replaceChildren();
        markersG.replaceChildren();
        const { set, pref, train } = sel();
        const pts = train && !stops.includes(DEPOT) ? [...stops, DEPOT] : [...stops];
        stops.forEach((id, i) => marker(i, id, String(i + 1), i === 0 ? "#1a7f37" : "#b3261e", true));
        if (train && !stops.includes(DEPOT)) marker(-1, DEPOT, "CP", "#333", false);
        queueMicrotask(declutter);
        const pairs = [];
        for (let i = 0; i + 1 < pts.length; i++) pairs.push([pts[i], pts[i + 1]]);
        showQuery(pairs.length ? pairs : [["place:start", "place:end"]], set, pref);
        if (!stops.length) { out.textContent = "Click anywhere on the map to add a stop. Click a stop to remove it, or drag it to move it."; showOutput([], set, pref); return; }
        if (pts.length < 2) { out.innerHTML = `From <b style="font-size:16px">${nm(stops[0])}</b>. Click again to add a destination.`; showOutput([], set, pref); return; }
        const legs = [];
        for (const [a, b] of pairs) {
            const r = route(adj, a, b, set, pref);
            if (!r) { out.textContent = "No route found."; showOutput([], set, pref); return; }
            legs.push({ from: a, to: b, ...r });
            const line = r.path.map(posOf).map((p) => p.join(",")).join(" ");
            el("polyline", { points: line, fill: "none", stroke: "#fff", "stroke-width": 26, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.8 }, routeG);
            el("polyline", { points: line, fill: "none", stroke: "#e6a100", "stroke-width": 16, "stroke-linejoin": "round", "stroke-linecap": "round" }, routeG);
        }
        const sum = (k) => legs.reduce((s, l) => s + l[k], 0);
        const mins = Math.round(sum("t")), km = sum("m") / 1000, c = sum("c");
        const names = pts.map((id, i) => `${id === DEPOT && i === pts.length - 1 && train ? "CP" : i + 1}. ${nm(id)}`).join("<br>");
        out.innerHTML = `<b>${mins >= 90 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`}</b><br>${km.toFixed(1)} km, climbing ${Math.round(sum("a"))} m, ${c} streetcar ${c === 1 ? "boarding" : "boardings"}<div class="stops">${names}</div>${train ? "Your train leaves from the depot, so allow time before departure." : ""}`;
        showOutput(legs, set, pref);
    }
    document.querySelectorAll("input").forEach((i) => i.addEventListener("change", draw));
    svg.appendChild(markersG);
    ready = true;
    draw();
    apply();
});
