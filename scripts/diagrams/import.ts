// Adds a figure that was designed by hand, such as a frame exported from Figma:
//
//   bun scripts/diagrams/import.ts NAME light.webp dark.webp --figma FILE_KEY LIGHT_NODE DARK_NODE
//   bun scripts/diagrams/import.ts NAME light.webp dark.webp   # keep the recorded design
//
// It copies the pair to src/assets/img/diagrams/ under the names the pages use,
// embeds the provenance in both files as XMP, and records the figure in
// manifest.json with a fingerprint of every page section that shows it, so
// that check.ts reports the figure when one of those sections changes. A
// figure that already has an entry keeps its `verified` record and its
// `accepted` date. render.ts never touches a figure added this way, because no
// file in figures/ draws it.
//
// Needs webpmux (`brew install webp`).

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    type Design,
    placements,
    readManifest,
    sourceOf,
    today,
    writeManifest,
} from "./provenance";

const OUT = join(import.meta.dir, "../../src/assets/img/diagrams");
const [name, lightFile, darkFile, ...rest] = process.argv.slice(2);
if (!name || !lightFile || !darkFile) {
    console.error("usage: import.ts NAME light.webp dark.webp [--figma FILE LIGHT_NODE DARK_NODE]");
    process.exit(1);
}

const manifest = readManifest();
const entry = manifest[name];
const at = rest.indexOf("--figma");
const design: Design | undefined =
    at >= 0
        ? { tool: "figma", file: rest[at + 1], light: rest[at + 2], dark: rest[at + 3] }
        : entry?.design;
if (!design) {
    console.error(`${name} has no recorded design; pass --figma FILE LIGHT_NODE DARK_NODE`);
    process.exit(1);
}

const shown = placements(name);
const escapeXml = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const against = entry?.verified
    ? `${entry.verified.against} on ${entry.verified.on}`
    : "nothing recorded";
const source = `figma ${design.file} nodes ${design.light} (light) and ${design.dark} (dark)`;
const description = `${name}, designed in ${source}. Verified against ${against}. Shown on ${[...new Set(shown.map((p) => p.page))].join(", ") || "no page"}. Provenance and section fingerprints: scripts/diagrams/manifest.json.`;
const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:source>${escapeXml(source)}</dc:source><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(description)}</rdf:li></rdf:Alt></dc:description></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;

const work = mkdtempSync(join(tmpdir(), "diagrams-import-"));
const meta = join(work, "meta.xmp");
writeFileSync(meta, xmp);
mkdirSync(join(OUT, "light"), { recursive: true });
for (const [input, out] of [
    [lightFile, join(OUT, "light", `${name}-light.webp`)],
    [darkFile, join(OUT, `${name}.webp`)],
] as const) {
    const plain = join(work, "in.webp");
    copyFileSync(input, plain);
    execFileSync("webpmux", ["-set", "xmp", meta, plain, "-o", `${plain}.xmp`], {
        stdio: "ignore",
    });
    renameSync(`${plain}.xmp`, out);
}

manifest[name] = {
    design,
    verified: entry?.verified,
    rendered: today(),
    accepted: entry?.accepted,
    // A new figure is fingerprinted now; an existing one keeps what it was
    // drawn against, so a page that changed since is still reported
    placements: entry?.placements ?? shown,
};
writeManifest(manifest);
console.log(`${name}: imported from ${sourceOf(manifest[name])}`);
