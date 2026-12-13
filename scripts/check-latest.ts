/**
 * Finds the changes that are documented for a release that has not happened.
 *
 * A page that describes something not yet in a release marks it `Latest`
 * instead of guessing the version it will ship in. Which release a change
 * reaches is known only once that release is out, so the marker stays until
 * someone has run the change on the released binary and replaced it with the
 * real version.
 *
 * Three forms count as a marker:
 *
 * - `<Since v="Latest" />`, a badge, which renders as "Unreleased".
 * - A sentence that names it, such as "From SurrealDB Latest, the server
 *   refuses to start" or "Before Latest, the same error was `Internal`".
 * - A parenthetical such as "(from Latest)".
 *
 * Code fences and inline code are not read, so a page can quote a marker.
 *
 * The markers belong on the long-running `latest-main` branch and nowhere
 * else, so on any other branch, including `main`, this fails and names every
 * marker with its line. On `latest-main` it lists them and passes. After a
 * release, run it with `--list` to get the worklist: each marker is checked on
 * the new binary, then either replaced with the version it shipped in or left
 * for the next release.
 *
 * It reads the repository only, so it needs no network.
 *
 * Usage: bun scripts/check-latest.ts [--list]
 */

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CONTENT = join(ROOT, "src/content");

/** The one branch that may hold markers. */
const MARKER_BRANCH = "latest-main";

const BADGE = /<Since\b[^>]*\bv=["']Latest["']/;
const SENTENCE = /\b(?:From|from|Before|before|Since|since) (?:SurrealDB )?Latest\b/;

interface Marker {
    file: string;
    line: number;
    text: string;
}

function* contentFiles(dir: string): Generator<string> {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);

        if (entry.isDirectory()) yield* contentFiles(path);
        else if (/\.mdx?$/.test(entry.name)) yield path;
    }
}

/** Every marker in one page, ignoring fenced code and inline code. */
function markersIn(file: string): Marker[] {
    const markers: Marker[] = [];
    let fence: string | undefined;

    for (const [index, raw] of readFileSync(file, "utf8").split("\n").entries()) {
        const marker = raw.match(/^\s*(`{3,}|~{3,})/)?.[1];

        if (marker) {
            if (!fence) fence = marker;
            else if (marker[0] === fence[0] && marker.length >= fence.length) fence = undefined;
            continue;
        }

        if (fence) continue;

        const line = raw.replace(/`[^`]*`/g, "");

        if (BADGE.test(line) || SENTENCE.test(line)) {
            markers.push({
                file: relative(ROOT, file),
                line: index + 1,
                text: raw.trim().replace(/\s+/g, " ").slice(0, 140),
            });
        }
    }

    return markers;
}

function git(...args: string[]): string | undefined {
    try {
        return execFileSync("git", args, {
            cwd: ROOT,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
    } catch {
        return undefined;
    }
}

/**
 * Whether the checked-out commit branches from `latest-main` rather than from
 * `main`: its merge base with `origin/latest-main` is a commit that `main` does
 * not contain. CI runs on push, where no pull request base is known, so this is
 * how a branch opened against `latest-main` is told apart from one opened
 * against `main`. It needs the history of both branches, and answers false
 * without them.
 */
function branchesFromMarkerBranch(): boolean {
    const base = git("merge-base", "HEAD", `origin/${MARKER_BRANCH}`);
    if (!base || !git("rev-parse", "--verify", "--quiet", "origin/main")) return false;

    return git("merge-base", "--is-ancestor", base, "origin/main") === undefined;
}

/**
 * The branch the markers will land on: the base of a pull request in CI, then
 * `latest-main` for any branch that branches from it, then the pushed branch
 * in CI or the checked-out branch locally.
 */
function currentBranch(): string {
    if (process.env.GITHUB_BASE_REF) return process.env.GITHUB_BASE_REF;
    if (branchesFromMarkerBranch()) return MARKER_BRANCH;

    return process.env.GITHUB_REF_NAME || git("branch", "--show-current") || "";
}

const listOnly = process.argv.includes("--list");
const markers = [...contentFiles(CONTENT)].flatMap(markersIn);
const branch = currentBranch();
const allowed = listOnly || branch === MARKER_BRANCH;

for (const { file, line, text } of markers) {
    if (!allowed && process.env.GITHUB_ACTIONS) {
        console.log(
            `::error file=${file},line=${line}::Replace Latest with the release this ships in.`,
        );
    }

    console.log(`${file}:${line}  ${text}`);
}

console.log(`[latest] ${markers.length} unreleased markers`);

if (markers.length > 0 && !allowed) {
    console.error(
        `[latest] Markers belong on the ${MARKER_BRANCH} branch only${branch ? `, and this is ${branch}` : ""}. ` +
            "Check each change on the released binary and write the version it shipped in.",
    );
    process.exit(1);
}
