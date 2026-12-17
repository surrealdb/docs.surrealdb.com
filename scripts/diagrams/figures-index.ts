// Loads every figure in `figures/`, with the file it comes from and what it
// was verified against.

import { readdirSync } from "node:fs";
import { join } from "node:path";
import type { Figure } from "./lib";
import { readManifest, type Verified } from "./provenance";

export type LoadedFigure = { figure: Figure; file: string; verified?: Verified };

export async function loadFigures(): Promise<LoadedFigure[]> {
    const loaded: LoadedFigure[] = [];
    // A figure that has a design is not drawn by code, even if its source is still here
    const manifest = readManifest();
    for (const name of readdirSync(join(import.meta.dir, "figures")).sort()) {
        if (!name.endsWith(".ts")) continue;
        const mod = await import(join(import.meta.dir, "figures", name));
        const figures: Figure[] = Array.isArray(mod.default) ? mod.default : [mod.default];
        for (const figure of figures) {
            if (manifest[figure.name]?.design) continue;
            loaded.push({
                figure,
                file: `scripts/diagrams/figures/${name}`,
                verified: figure.verified ?? mod.verified,
            });
        }
    }
    return loaded;
}
