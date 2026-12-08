/**
 * Checks that the capabilities guide names every HTTP route and experimental
 * feature that the newest stable release accepts, and no name it does not.
 *
 * The names come from `surrealdb/rpc/src/capabilities/mod.rs` of
 * surrealdb/surrealdb at the newest stable tag, read from a local clone
 * (`~/surrealdb`, or `SURREALDB_REPO`) or from GitHub when there is none.
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import { ROOT, releaseTags } from "./system-info/data";

const GUIDE = join(ROOT, "src/content/learn/security/authorization/capabilities.mdx");
const SOURCE = "surrealdb/rpc/src/capabilities/mod.rs";
const repo = process.env.SURREALDB_REPO ?? join(homedir(), "surrealdb");

async function source(version: string): Promise<string> {
    if (existsSync(join(repo, ".git"))) {
        const p = Bun.spawnSync(["git", "-C", repo, "show", `v${version}:${SOURCE}`]);

        if (p.exitCode === 0) return p.stdout.toString();
    }

    const res = await fetch(
        `https://raw.githubusercontent.com/surrealdb/surrealdb/v${version}/${SOURCE}`,
    );

    if (!res.ok) throw new Error(`Cannot read ${SOURCE} at v${version}: ${res.status}`);

    return res.text();
}

/** The quoted names in the `from_str` match of an enum's `FromStr` impl. */
function names(code: string, type: string): string[] {
    const start = code.indexOf(`impl std::str::FromStr for ${type}`);
    const end = code.indexOf("\n}\n", start);
    const body = code.slice(start, end);

    return [...body.matchAll(/"([a-z]+)"\s*=>/g)].map((m) => m[1]!);
}

const latest = (await releaseTags()).at(-1)!.name;
const code = await source(latest);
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
    guide.indexOf("--allow-experimental"),
    guide.indexOf("--allow-eval-query"),
);

for (const name of experimental) {
    if (!option.includes(`\`${name}\``))
        problems.push(`Experimental feature \`${name}\` is not named under --allow-experimental.`);
}

if (problems.length > 0) {
    console.error(
        `[capabilities] the guide differs from SurrealDB ${latest}:\n- ${problems.join("\n- ")}`,
    );
    process.exit(1);
}

console.log(
    `[capabilities] ${routes.length} routes and ${experimental.length} experimental features match SurrealDB ${latest}`,
);
