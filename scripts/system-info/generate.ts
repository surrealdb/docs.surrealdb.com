/**
 * Probes `surreal` binaries and writes what SurrealQL reports into
 * `public/system-info/data.json`, then the reference page from it.
 *
 *   bun scripts/system-info/generate.ts                  the newest stable release
 *   bun scripts/system-info/generate.ts --all            every stable release since 2.0.0
 *   bun scripts/system-info/generate.ts --version 3.3.0  one release
 *   bun scripts/system-info/generate.ts --binary <path>  a binary you built, as the newest release
 *
 * A release is run with the `surreal` launcher, which installs it beside the
 * default on first use and leaves the default as it is. CI runs the first form
 * and fails when the committed files differ, so a release that changes what
 * SurrealQL reports reaches the page and the chart in the same change.
 */
import { DATA_FILE, merge, readHistory, releaseTags } from "./data";
import { writePage } from "./page";
import { ensureBinary, type Probe, probe, versionOf } from "./probe";

const args = process.argv.slice(2);
const option = (name: string) => {
    const at = args.indexOf(name);

    return at >= 0 ? args[at + 1] : undefined;
};

const tags = await releaseTags();
const names = tags.map((tag) => tag.name);
const newest = names.length - 1;
const targets: number[] = args.includes("--all")
    ? names.map((_, i) => i)
    : option("--version")
      ? [names.indexOf(option("--version") as string)]
      : [newest];

if (targets.some((i) => i < 0)) {
    throw new Error(`${option("--version")} is not a stable release since 2.0.0`);
}

const probes = new Map<number, Probe>();
const explicit = option("--binary");
const queue = [...targets];

async function worker() {
    for (let index = queue.shift(); index !== undefined; index = queue.shift()) {
        const name = names[index] as string;
        const binary = explicit ? [explicit] : ensureBinary(name);
        const found = versionOf(binary);

        if (!explicit && found !== name)
            throw new Error(`${binary.join(" ")} is ${found}, not ${name}`);

        probes.set(index, await probe(binary));
        console.log(`probed ${name}`);
    }
}

await Promise.all(Array.from({ length: args.includes("--all") ? 4 : 1 }, worker));

const history = merge(await readHistory(), tags, probes);

await Bun.write(DATA_FILE, JSON.stringify(history) + "\n");
console.log(`${DATA_FILE}: ${history.items.length} items over ${tags.length} releases`);

await writePage(history);
