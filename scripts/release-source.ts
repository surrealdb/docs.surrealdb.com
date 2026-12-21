/**
 * Reads one file of the surrealdb/surrealdb source at a release tag, for the
 * scripts that generate or check a page from the engine's source.
 *
 * The file comes from a local clone (`~/surrealdb`, or `SURREALDB_REPO`) read
 * with git, and from raw.githubusercontent.com when the clone lacks the tag.
 * It returns `undefined` when neither has the tag, which is what a release
 * looks like while its tag exists only in the private repository, so that a
 * caller can fall back to the data it has already committed. Any other
 * failure throws.
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const repo = process.env.SURREALDB_REPO ?? join(homedir(), "surrealdb");

export async function readReleaseSource(
    version: string,
    path: string,
): Promise<string | undefined> {
    if (existsSync(join(repo, ".git"))) {
        const p = Bun.spawnSync(["git", "-C", repo, "show", `v${version}:${path}`]);

        if (p.exitCode === 0) return p.stdout.toString();
    }

    const res = await fetch(
        `https://raw.githubusercontent.com/surrealdb/surrealdb/v${version}/${path}`,
    );

    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`Cannot read ${path} at v${version}: ${res.status}`);

    return res.text();
}
