/**
 * Checks that the capabilities reference names every HTTP route and experimental
 * feature that the newest stable release accepts, and no name it does not.
 *
 * The names come from `surrealdb/rpc/src/capabilities/mod.rs` of
 * surrealdb/surrealdb at the newest stable tag, read from a local clone
 * (`~/surrealdb`, or `SURREALDB_REPO`) or from GitHub when there is none. A
 * release whose tag is not public yet cannot be checked, and is reported as
 * skipped.
 */
import { join } from "node:path";

import { readReleaseSource } from "./release-source";
import { ROOT, releaseTags } from "./system-info/data";

const GUIDE = join(ROOT, "src/content/reference/server/capabilities.mdx");
const SOURCE = "surrealdb/rpc/src/capabilities/mod.rs";
/** The quoted names in the `from_str` match of an enum's `FromStr` impl. */
function names(code: string, type: string): string[] {
    const start = code.indexOf(`impl std::str::FromStr for ${type}`);
    const end = code.indexOf("\n}\n", start);
    const body = code.slice(start, end);

    return [...body.matchAll(/"([a-z]+)"\s*=>/g)].map((m) => m[1]!);
}

const latest = (await releaseTags()).at(-1)!.name;
const code = await readReleaseSource(latest, SOURCE);

if (code === undefined) {
    console.warn(`[capabilities] ${SOURCE} at v${latest} is not public: skipped`);
    process.exit(0);
}

const guide = await Bun.file(GUIDE).text();

const routes = names(code, "RouteTarget");
const experimental = names(code, "ExperimentalTarget");

const problems: string[] = [];

if (routes.length === 0 || experimental.length === 0) {
    problems.push(
        `Found no route or experimental names in ${SOURCE} at ${latest}; the extractor needs a new path or pattern.`,
    );
}

const table = guide.slice(
    guide.indexOf("### HTTP route names"),
    guide.indexOf("### RPC method names"),
);
const documentedRoutes = [...table.matchAll(/^\| `([a-z]+)`/gm)].map((m) => m[1]!);

for (const name of routes) {
    if (!documentedRoutes.includes(name))
        problems.push(`HTTP route \`${name}\` is not in the route names table.`);
}

for (const name of documentedRoutes) {
    if (!routes.includes(name))
        problems.push(`The route names table lists \`${name}\`, which ${latest} does not accept.`);
}

const option = guide.slice(
    guide.indexOf("## Experimental features"),
    guide.indexOf("## GQL entry surfaces"),
);

for (const name of experimental) {
    if (!option.includes(`\`${name}\``))
        problems.push(
            `Experimental feature \`${name}\` is not in the experimental features table.`,
        );
}

if (problems.length > 0) {
    console.error(
        `[capabilities] the capabilities reference differs from SurrealDB ${latest}:\n- ${problems.join("\n- ")}`,
    );
    process.exit(1);
}

console.log(
    `[capabilities] ${routes.length} routes and ${experimental.length} experimental features match SurrealDB ${latest}`,
);
