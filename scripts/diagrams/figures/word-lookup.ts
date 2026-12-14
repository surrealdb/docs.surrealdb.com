// The root lookup in the word lookup walkthrough: a click on one form of a
// word reaches the dictionary form, and the dictionary form reaches every
// other form of the word. The counts are the lines of Faust, Part I that
// contain each form, from the walkthrough's own data files.

import { arrow, type Figure, MONO, markers, rect, svg, type Theme, text } from "../lib";
import type { Verified } from "../provenance";

export const verified: Verified = {
    against: "the word lookup walkthrough data files, loaded into SurrealDB 4.1.0",
    on: "2026-12-09",
};

// Forms of de:sein and the number of lines that contain each, most frequent first
const FORMS: [string, number][] = [
    ["ist", 373],
    ["sind", 76],
    ["bin", 71],
    ["war", 60],
    ["bist", 37],
    ["sei", 30],
    ["seid", 26],
    ["gewesen", 7],
    ["waren", 5],
    ["wäre", 4],
    ["wärst", 3],
];

const OTHER_FORMS = 7;
const TOTAL_FORMS = FORMS.length + OTHER_FORMS;
const TOTAL_LINES = 745;

const wordLookupRoot: Figure = {
    name: "word-lookup-root",
    width: 2400,
    height: 800,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];

        // The clicked line
        s.push(
            text(60, 80, "1  A reader clicks bin", { size: 30, fill: t.muted, anchor: "start" }),
        );
        s.push(rect(60, 120, 640, 220, { fill: t.card }));
        s.push(text(90, 180, "line 367, Faust", { size: 24, fill: t.muted, anchor: "start" }));
        const mono = 20;
        const x0 = 90;
        s.push(
            rect(x0 + 4 * mono - 6, 210, 3 * mono + 12, 56, {
                fill: t.accentBg,
                stroke: t.accent,
                r: 10,
            }),
        );
        s.push(
            text(x0, 250, "Und bin so klug als wie zuvor", {
                size: 33,
                fill: t.text,
                font: MONO,
                anchor: "start",
            }),
        );
        s.push(
            text(x0, 306, "de:bin", {
                size: 26,
                fill: t.accent,
                font: MONO,
                anchor: "start",
                weight: 700,
            }),
        );

        // The dictionary form
        const cx = 1000;
        const cy = 470;
        s.push(
            text(cx, 80, "2  Its root field names the dictionary form", {
                size: 30,
                fill: t.muted,
            }),
        );
        s.push(rect(cx - 150, cy - 90, 300, 180, { fill: t.accentBg, stroke: t.accent }));
        s.push(text(cx, cy - 8, "de:sein", { size: 44, fill: t.text, font: MONO, weight: 700 }));
        s.push(text(cx, cy + 46, "to be, to exist", { size: 28, fill: t.muted }));
        s.push(arrow(520, 340, cx - 120, cy - 92, t.accent, 5));
        s.push(
            text(640, 440, "root", {
                size: 28,
                fill: t.accent,
                font: MONO,
                weight: 700,
                halo: t.bg,
            }),
        );

        // Every other form, reached through the backlinks of sein
        s.push(
            text(1330, 80, "3  Its backlinks list every form, and each form's lines", {
                size: 30,
                fill: t.muted,
                anchor: "start",
            }),
        );
        s.push(rect(1330, 120, 1010, 560, { fill: t.panel, r: 22 }));
        s.push(arrow(cx + 150, cy, 1322, cy, t.line, 5));
        s.push(
            text(1336, 172, "de:sein<~(de FIELD root), with the lines each form appears in", {
                size: 24,
                fill: t.muted,
                font: MONO,
                anchor: "start",
            }),
        );
        const colX = [1360, 1680, 2000];
        const chipW = 300;
        const chipH = 84;
        FORMS.forEach(([form, n], i) => {
            const x = colX[i % 3];
            const y = 210 + Math.floor(i / 3) * 114;
            const clicked = form === "bin";
            s.push(
                rect(x, y, chipW, chipH, {
                    fill: clicked ? t.accentBg : t.card,
                    stroke: clicked ? t.accent : undefined,
                    r: 14,
                }),
            );
            s.push(
                text(x + 24, y + 54, form, {
                    size: 32,
                    fill: t.text,
                    font: MONO,
                    weight: 600,
                    anchor: "start",
                }),
            );
            s.push(
                text(x + chipW - 24, y + 52, String(n), { size: 28, fill: t.muted, anchor: "end" }),
            );
        });
        const lx = colX[FORMS.length % 3];
        const ly = 210 + Math.floor(FORMS.length / 3) * 114;
        s.push(
            rect(lx, ly, chipW, chipH, {
                fill: t.panel,
                r: 14,
                stroke: t.line,
                strokeWidth: 2,
                dash: "10 8",
            }),
        );
        s.push(
            text(lx + chipW / 2, ly + 54, `${OTHER_FORMS} more forms`, { size: 26, fill: t.muted }),
        );

        s.push(
            text(
                60,
                760,
                `${TOTAL_FORMS} forms with the root sein appear in ${TOTAL_LINES} lines of the play, and the lookup returns every one of them from a click on bin.`,
                { size: 30, fill: t.text, anchor: "start", weight: 600 },
            ),
        );
        return svg(wordLookupRoot, t, s.join(""));
    },
};

export default [wordLookupRoot];
