// Reports figures that may no longer match the pages they are on:
//
//   bun scripts/diagrams/check.ts                 # report, exit 0
//   bun scripts/diagrams/check.ts --strict        # report, exit 1 if anything needs a look
//   bun scripts/diagrams/check.ts --accept NAME   # record the current sections as checked
//   bun scripts/diagrams/check.ts --accept all
//
// Figures drawn by code come from scripts/diagrams/figures. Figures designed by
// hand have only a manifest entry, which records their design file and the
// sections they were drawn to match, and are checked the same way.
//
// A figure needs a look when the text of a section that shows it has changed
// since it was rendered or accepted, when it has been placed somewhere new or
// removed from a page, or when nothing records what it was verified against.
// The check cannot tell whether the figure is now wrong, only that the words
// it was drawn to match are different. After looking, either fix and re-render
// the figure, or accept it as still accurate.
//
// It also checks the figures in shared.json: that each public copy matches the
// rendered image and, when a clone of www.surrealdb.com is at
// ~/www.surrealdb.com or WWW_REPO, that the lessons listed for a figure show
// it and that no other lesson does.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { loadFigures } from "./figures-index";
import {
    type ManifestEntry,
    type Placement,
    placements,
    readManifest,
    sourceOf,
    today,
    writeManifest,
} from "./provenance";
import { sharedIssues } from "./shared";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const acceptAt = args.indexOf("--accept");
const accept = acceptAt >= 0 ? (args[acceptAt + 1] ?? "") : undefined;

const manifest = readManifest();
const figures = await loadFigures();
const key = (p: Placement) => `${p.page} # ${p.heading}`;
const notes: string[] = [];

type Checked = {
    name: string;
    file: string;
    verified?: ManifestEntry["verified"];
    designed: boolean;
};
const checked: Checked[] = figures.map(({ figure, file, verified }) => ({
    name: figure.name,
    file,
    verified,
    designed: false,
}));
const drawn = new Set(checked.map((c) => c.name));
for (const [name, entry] of Object.entries(manifest))
    if (!drawn.has(name) && entry.design)
        checked.push({ name, file: sourceOf(entry), verified: entry.verified, designed: true });

for (const { name, file, verified, designed } of checked) {
    const now = placements(name);
    const entry = manifest[name];
    if (accept === "all" || accept === name) {
        manifest[name] = {
            ...entry,
            figure: designed ? undefined : file,
            verified,
            accepted: today(),
            placements: now,
        };
        continue;
    }
    const issues: string[] = [];
    if (!verified) issues.push("nothing records what it was verified against");
    if (!entry) issues.push("not in manifest.json; render it or accept it");
    if (now.length === 0) issues.push("not shown on any page");
    if (!existsSync(join(import.meta.dir, `../../src/assets/img/diagrams/${name}.webp`)))
        issues.push(designed ? "no image; run import.ts" : "no rendered image; run render.ts");
    if (entry) {
        const before = new Map(entry.placements.map((p) => [key(p), p.hash]));
        const after = new Map(now.map((p) => [key(p), p.hash]));
        for (const [k, hash] of after) {
            if (!before.has(k)) issues.push(`newly shown in ${k}`);
            else if (before.get(k) !== hash) issues.push(`section changed: ${k}`);
        }
        for (const k of before.keys()) if (!after.has(k)) issues.push(`no longer shown in ${k}`);
    }
    if (issues.length) notes.push(`${name} (${file})\n${issues.map((i) => `  - ${i}`).join("\n")}`);
}

// Images with no figure source left to draw them
const named = new Set(checked.map((c) => c.name));
for (const image of readdirSync(join(import.meta.dir, "../../src/assets/img/diagrams"))) {
    const name = image.replace(/\.webp$/, "");
    if (image.endsWith(".webp") && !named.has(name))
        notes.push(`${name}\n  - image has no figure in scripts/diagrams/figures`);
}

// Figures shared with SurrealDB University lessons, and the lessons that show them
notes.push(...sharedIssues(named));

if (accept !== undefined) {
    writeManifest(manifest);
    console.log(`Accepted ${accept === "all" ? "every figure" : accept} as matching its pages.`);
} else if (notes.length) {
    console.log(`${notes.length} figure(s) to look at:\n\n${notes.join("\n\n")}`);
    if (strict) process.exit(1);
} else {
    console.log(`All ${checked.length} figures match the pages they were drawn for.`);
}
