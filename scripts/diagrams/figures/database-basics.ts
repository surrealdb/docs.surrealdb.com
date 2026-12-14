// Figures for the database basics section in learn/database-basics. Each one
// draws the example on its page, with the values that example returns.

import {
    arrow,
    type Figure,
    line,
    link,
    MONO,
    markers,
    type Node,
    node,
    rect,
    svg,
    type Theme,
    text,
} from "../lib";
import type { Verified } from "../provenance";

export const verified: Verified = {
    against: "SurrealDB 4.0.1, running each page's example",
    on: "2026-11-17",
};

// A record drawn as a card: its record ID on top, then one line per field
const card = (
    s: string[],
    t: Theme,
    x: number,
    y: number,
    w: number,
    title: string,
    lines: string[],
    o: { stroke?: string; titleColour?: string } = {},
): number => {
    const h = 76 + lines.length * 42;
    s.push(rect(x, y, w, h, { fill: t.card, stroke: o.stroke }));
    s.push(
        text(x + 28, y + 50, title, {
            size: 28,
            fill: o.titleColour ?? t.accent,
            weight: 700,
            anchor: "start",
            font: MONO,
        }),
    );
    lines.forEach((l, i) => {
        s.push(
            // Leading spaces collapse in SVG text, so indentation uses no-break spaces
            text(
                x + 28,
                y + 100 + i * 42,
                l.replace(/^ +/, (m) => "\u00a0".repeat(m.length)),
                {
                    size: 24,
                    fill: t.text,
                    anchor: "start",
                    font: MONO,
                },
            ),
        );
    });
    return h;
};

const panel = (s: string[], t: Theme, x: number, title: string, caption: string) => {
    s.push(rect(x, 60, 720, 780, { fill: t.panel }));
    s.push(text(x + 360, 124, title, { size: 36, fill: t.text, weight: 700 }));
    s.push(text(x + 360, 806, caption, { size: 24, fill: t.muted }));
};

// The book and author examples on the data models page, in three models
const dataModelShapes: Figure = {
    name: "data-model-shapes",
    width: 2400,
    height: 960,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];

        // Relational: a book that links to a separate author record
        const rx = 60;
        panel(s, t, rx, "Relational", "The book links to a separate author record");
        card(s, t, rx + 40, 180, 640, "book:earthsea", [
            "title: 'A Wizard of Earthsea'",
            "author: author:ursula",
        ]);
        card(s, t, rx + 40, 500, 640, "author:ursula", ["name: 'Ursula K. Le Guin'"]);
        s.push(arrow(rx + 230, 352, rx + 230, 490, t.accent, 4));
        s.push(
            text(rx + 250, 430, "record link", {
                size: 24,
                fill: t.accent,
                weight: 600,
                anchor: "start",
                font: MONO,
            }),
        );

        // Document: everything about the book nested in one record
        const dx = 840;
        panel(s, t, dx, "Document", "Everything about the book is in one record");
        card(s, t, dx + 40, 180, 640, "book:dispossessed", [
            "title: 'The Dispossessed',",
            "author: {",
            "    name: 'Ursula K. Le Guin',",
            "    born: 1929",
            "},",
            "tags: [",
            "    'science fiction',",
            "    'politics'",
            "]",
        ]);

        // Graph: readers connected by edges, then a read edge to the book
        const gx = 1620;
        panel(s, t, gx, "Graph", "Edges connect one record to the next");
        const ana: Node = { x: gx + 200, y: 240, w: 260, h: 84 };
        const ben: Node = { x: gx + 520, y: 400, w: 260, h: 84 };
        const chloe: Node = { x: gx + 200, y: 560, w: 260, h: 84 };
        const book: Node = { x: gx + 500, y: 710, w: 300, h: 84 };
        const halo = t.panel;
        s.push(link(ana, ben, t.accent, { label: "knows", halo }));
        s.push(link(ben, chloe, t.accent, { label: "knows", halo }));
        s.push(link(chloe, book, t.accent, { label: "read", halo }));
        s.push(node(ana, "reader:ana", t, { state: "active", size: 26 }));
        s.push(node(ben, "reader:ben", t, { size: 26 }));
        s.push(node(chloe, "reader:chloe", t, { size: 26 }));
        s.push(node(book, "book:earthsea", t, { size: 26 }));

        s.push(
            text(
                60,
                910,
                "The records from the examples on the data models page. All three styles work in the same SurrealDB database.",
                { size: 26, fill: t.muted, anchor: "start" },
            ),
        );
        return svg(dataModelShapes, t, s.join(""));
    },
};

type Step = { label: string; sub: string; kind?: "ok" | "fail" };

// One transfer: the balances before, the statements inside the transaction,
// and the balances after
const transferRow = (
    s: string[],
    t: Theme,
    y: number,
    title: string,
    steps: Step[],
    end: { title: string; lines: string[]; ok: boolean },
) => {
    s.push(text(80, y - 80, title, { size: 32, fill: t.text, weight: 700, anchor: "start" }));
    const h = 160;
    card(s, t, 80, y, 300, "before", ["alice: 100", "bob: 20"], { titleColour: t.muted });

    const sx = 480;
    const sw = 320;
    const gap = 40;
    const boxW = steps.length * sw + (steps.length - 1) * gap + 60;
    s.push(
        rect(sx - 30, y - 20, boxW, h + 40, {
            fill: "none",
            stroke: t.line,
            dash: "12 10",
        }),
    );
    s.push(
        text(sx - 10, y - 30, "transaction", {
            size: 22,
            fill: t.muted,
            anchor: "start",
            font: MONO,
        }),
    );
    s.push(arrow(380, y + h / 2, sx - 36, y + h / 2, t.line, 4));
    steps.forEach((st, i) => {
        const x = sx + i * (sw + gap);
        const colour = st.kind === "ok" ? t.green : st.kind === "fail" ? t.red : t.text;
        const fill = st.kind === "ok" ? t.greenBg : st.kind === "fail" ? t.redBg : t.card;
        s.push(rect(x, y, sw, h, { fill, stroke: st.kind ? colour : undefined }));
        s.push(
            text(x + sw / 2, y + 66, st.label, {
                size: 28,
                fill: colour,
                weight: 700,
                font: MONO,
            }),
        );
        s.push(text(x + sw / 2, y + 112, st.sub, { size: 24, fill: t.muted }));
        if (i < steps.length - 1) {
            s.push(arrow(x + sw + 4, y + h / 2, x + sw + gap - 6, y + h / 2, t.line, 4));
        }
    });

    const ex = sx - 30 + boxW + 60;
    s.push(arrow(sx - 30 + boxW + 4, y + h / 2, ex - 6, y + h / 2, end.ok ? t.green : t.red, 4));
    card(s, t, ex, y, 340, end.title, end.lines, {
        stroke: end.ok ? t.green : t.red,
        titleColour: end.ok ? t.green : t.red,
    });
};

// The two transfers on the transactions page: one that commits, and one that
// THROW rolls back
const transactionCommitRollback: Figure = {
    name: "transaction-commit-rollback",
    width: 2040,
    height: 900,
    draw(t: Theme) {
        const s: string[] = [markers([t.line, t.green, t.red])];
        transferRow(
            s,
            t,
            180,
            "Move 30 from Alice to Bob",
            [
                { label: "alice -= 30", sub: "alice: 70, not saved yet" },
                { label: "bob += 30", sub: "bob: 50, not saved yet" },
                { label: "COMMIT", sub: "save both changes", kind: "ok" },
            ],
            { title: "committed", lines: ["alice: 70", "bob: 50"], ok: true },
        );
        transferRow(
            s,
            t,
            580,
            "Move 150 from Alice to Bob",
            [
                { label: "alice -= 150", sub: "alice: -50, not saved yet" },
                { label: "bob += 150", sub: "bob: 170, not saved yet" },
                { label: "THROW", sub: "alice's balance < 0", kind: "fail" },
            ],
            { title: "rolled back", lines: ["alice: 100", "bob: 20"], ok: false },
        );
        s.push(
            text(
                80,
                860,
                "Changes inside a transaction are saved only at COMMIT. When a statement fails, every change in the transaction is discarded.",
                { size: 26, fill: t.muted, anchor: "start" },
            ),
        );
        return svg(transactionCommitRollback, t, s.join(""));
    },
};

// The campsite query on the database basics page, one step at a time
const campsiteQuery: Figure = {
    name: "campsite-query",
    width: 2400,
    height: 940,
    verified: {
        against: "SurrealDB 4.0.2, running the campsite query on the database basics page",
        on: "2026-12-07",
    },
    draw(t: Theme) {
        const s: string[] = [markers([t.line, t.green])];
        const rows = [
            {
                id: "camping_site:outback",
                name: "Outback Camping",
                facts: "distance: 49.7",
                checks: [
                    ["0 > 2", false],
                    ["50 > 2", true],
                    ["49.7 < 50", true],
                ],
            },
            {
                id: "camping_site:easy",
                name: "Easy Camping",
                facts: "distance: 10.1",
                checks: [
                    ["20 > 2", true],
                    ["1 > 2", false],
                    ["10.1 < 50", true],
                ],
            },
            {
                id: "camping_site:happy",
                name: "Happy Trails",
                facts: "distance: 30.0",
                checks: [
                    ["3 > 2", true],
                    ["5 > 2", true],
                    ["30.0 < 50", true],
                ],
            },
        ] as const;
        const top = 230;
        const rowH = 170;
        const gap = 28;
        const heading = (x: number, w: number, step: string, code: string) => {
            s.push(text(x, 90, step, { size: 26, fill: t.muted, anchor: "start" }));
            s.push(
                text(x, 140, code, {
                    size: 28,
                    fill: t.accent,
                    weight: 700,
                    anchor: "start",
                    font: MONO,
                }),
            );
            s.push(rect(x, 170, w, 4, { fill: t.line, r: 2 }));
        };

        // Step 1: FROM reads every record in the table
        heading(60, 620, "Step 1", "FROM camping_site");
        rows.forEach((r, i) => {
            const y = top + i * (rowH + gap);
            s.push(rect(60, y, 620, rowH, { fill: t.card }));
            s.push(
                text(88, y + 50, r.id, {
                    size: 26,
                    fill: t.accent,
                    weight: 700,
                    anchor: "start",
                    font: MONO,
                }),
            );
            s.push(
                text(88, y + 96, `name: '${r.name}'`, {
                    size: 24,
                    fill: t.text,
                    anchor: "start",
                    font: MONO,
                }),
            );
            s.push(
                text(88, y + 134, r.facts, { size: 24, fill: t.text, anchor: "start", font: MONO }),
            );
            s.push(arrow(690, y + rowH / 2, 744, y + rowH / 2, t.line, 4));
        });

        // Step 2: WHERE checks every condition for each record
        heading(750, 900, "Step 2", "WHERE bathrooms > 2 AND trails > 2 AND distance < 50");
        rows.forEach((r, i) => {
            const y = top + i * (rowH + gap);
            const kept = r.checks.every(([, ok]) => ok);
            const colour = kept ? t.green : t.red;
            s.push(rect(750, y, 900, rowH, { fill: kept ? t.greenBg : t.redBg, stroke: colour }));
            s.push(
                text(
                    780,
                    y + 42,
                    kept ? "every condition is true: kept" : "a condition is false: dropped",
                    {
                        size: 24,
                        fill: colour,
                        weight: 700,
                        anchor: "start",
                    },
                ),
            );
            r.checks.forEach(([expr, ok], j) => {
                const cx = 780 + j * 285;
                s.push(rect(cx, y + 68, 270, 78, { fill: t.card, r: 14 }));
                s.push(text(cx + 135, y + 98, expr, { size: 24, fill: t.text, font: MONO }));
                s.push(
                    text(cx + 135, y + 130, ok ? "true" : "false", {
                        size: 24,
                        fill: ok ? t.green : t.red,
                        weight: 700,
                        font: MONO,
                    }),
                );
            });
        });
        ["bathrooms", "trails", "distance"].forEach((f, j) => {
            s.push(text(780 + j * 285 + 135, 205, f, { size: 22, fill: t.muted, font: MONO }));
        });

        // Step 3: SELECT keeps the name of each record that was kept
        heading(1720, 620, "Step 3", "SELECT name");
        const ry = top + 2 * (rowH + gap);
        s.push(arrow(1660, ry + rowH / 2, 1714, ry + rowH / 2, t.green, 4));
        s.push(rect(1720, ry, 620, rowH, { fill: t.card, stroke: t.green }));
        s.push(
            text(1748, ry + 50, "result", {
                size: 26,
                fill: t.green,
                weight: 700,
                anchor: "start",
                font: MONO,
            }),
        );
        s.push(
            text(1748, ry + 104, "[ { name: 'Happy Trails' } ]", {
                size: 24,
                fill: t.text,
                anchor: "start",
                font: MONO,
            }),
        );
        s.push(
            text(1720, top + 20, "The two dropped records", {
                size: 24,
                fill: t.muted,
                anchor: "start",
            }),
        );
        s.push(
            text(1720, top + 54, "never reach SELECT.", {
                size: 24,
                fill: t.muted,
                anchor: "start",
            }),
        );
        s.push(
            text(
                60,
                900,
                "Each record is checked against every condition. Only a record for which all three are true is kept, and SELECT returns just its name.",
                { size: 26, fill: t.muted, anchor: "start" },
            ),
        );
        return svg(campsiteQuery, t, s.join(""));
    },
};

// The real-life events on the transactions page: each has two sides that
// change together
const transactionTwoSides: Figure = {
    name: "transaction-two-sides",
    width: 2400,
    height: 800,
    verified: {
        against: "the transactions page's own examples of an event with two sides",
        on: "2026-12-07",
    },
    draw(t: Theme) {
        const s: string[] = [];
        const events = [
            { title: "Handing over $100", a: ["You", "wallet: -100"], b: ["Them", "wallet: +100"] },
            {
                title: "Hiring a person",
                a: ["Company", "employees: +1"],
                b: ["Person", "employer: set"],
            },
            { title: "Eating a cake", a: ["Cake", "cakes: -1"], b: ["You", "eaten: +1"] },
        ];
        events.forEach((e, i) => {
            const x = 60 + i * 800;
            s.push(rect(x, 60, 680, 480, { fill: t.panel }));
            s.push(text(x + 340, 124, e.title, { size: 36, fill: t.text, weight: 700 }));
            [e.a, e.b].forEach(([who, change], k) => {
                const cx = x + 40 + k * 320;
                s.push(rect(cx, 170, 280, 150, { fill: t.card }));
                s.push(text(cx + 140, 232, who, { size: 28, fill: t.accent, weight: 700 }));
                s.push(text(cx + 140, 282, change, { size: 24, fill: t.text, font: MONO }));
            });
            s.push(line(x + 180, 320, x + 180, 352, t.line, 4));
            s.push(line(x + 500, 320, x + 500, 352, t.line, 4));
            s.push(line(x + 180, 352, x + 500, 352, t.line, 4));
            s.push(
                text(x + 340, 410, "one event, two sides", {
                    size: 26,
                    fill: t.accent,
                    weight: 600,
                }),
            );
            s.push(text(x + 340, 480, "both change together", { size: 24, fill: t.muted }));
        });
        s.push(
            text(
                60,
                640,
                "In a database, each side is a separate record, so a program can update one side and forget the other.",
                { size: 28, fill: t.text, anchor: "start" },
            ),
        );
        s.push(
            text(60, 696, "A transaction makes both sides change, or neither.", {
                size: 28,
                fill: t.text,
                weight: 700,
                anchor: "start",
            }),
        );
        return svg(transactionTwoSides, t, s.join(""));
    },
};

export default [dataModelShapes, transactionCommitRollback, campsiteQuery, transactionTwoSides];
