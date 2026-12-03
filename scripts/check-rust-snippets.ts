/**
 * Type-checks the Rust examples of the Rust SDK pages against the SDK.
 *
 * An example that calls a method the SDK does not have, passes the wrong
 * arguments or imports a name that was renamed still looks fine on the page.
 * Nothing runs it, and the page is read by developers and by coding agents that
 * copy it. This check extracts each `rust` code block, writes it as an example
 * of a scratch crate under `generated/rust-snippets`, and runs `cargo check`
 * on all of them with the SDK release pinned in
 * `scripts/rust-snippets/Cargo.toml` and its `Cargo.lock`, which is the release
 * that the SDK pages describe. A bump of that pin holds every example to the new release.
 *
 * The first run downloads and checks the SDK and its dependencies, which takes
 * a few minutes and about 700 MB of disk. After that the build is cached in
 * `generated/rust-snippets/target`, and a run takes seconds. A run that has
 * nothing to check, because no Rust example changed, builds nothing.
 *
 * An example is a fragment more often than a program. A block with a `fn main`
 * is checked as it is. Any other block is placed inside an `async fn` that
 * takes a `db: &Surreal<Any>` and returns a `Result`, where `use`, `struct`,
 * `impl` and `fn` items are allowed, so its statements may use `.await` and
 * `?`. By default only the errors that point at the API itself are reported: an
 * unresolved import or path, a method or field the type does not have, a call
 * with the wrong number of arguments, and code that does not parse.
 * `--all-errors` reports everything, including names a fragment never
 * declared.
 *
 * A block titled `Syntax` is a signature, not an example, and is not checked,
 * and neither is a block that imports a crate that the scratch crate does not
 * have, such as a web framework. A block that cannot compile on its own, such
 * as old code in a migration guide, takes `notest` in its info string
 * (```` ```rust notest ````).
 *
 * Like `check:python-snippets`, it reports the blocks the branch touched and
 * warns instead of failing, so existing examples cause no noise. In CI each
 * finding is an annotation on the page's line. The base is
 * `origin/<GITHUB_BASE_REF>` in a pull request and `origin/main` otherwise, or
 * the ref given with `--base`.
 *
 * Usage:
 *   bun scripts/check-rust-snippets.ts               the blocks this branch touched
 *   bun scripts/check-rust-snippets.ts --all         every block of the checked pages
 *   bun scripts/check-rust-snippets.ts --base REF    the same, against REF
 *   bun scripts/check-rust-snippets.ts --all-errors  every error, not only API errors
 *   bun scripts/check-rust-snippets.ts --strict      exit 1 when anything is found
 *   bun scripts/check-rust-snippets.ts --remind      warn that this check should be run, and run nothing
 */

import { execFileSync, spawnSync } from "node:child_process";
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { remind } from "./lib/snippet-reminder";

const ROOT = join(import.meta.dir, "..");
const CONTENT = "src/content";
const OUT = join(ROOT, "generated/rust-snippets");
const EXAMPLES = join(OUT, "examples");
const PIN = join(ROOT, "scripts/rust-snippets/Cargo.toml");
const LOCK = join(ROOT, "scripts/rust-snippets/Cargo.lock");

/** The pages whose examples are checked, as folders under `src/content`. */
const CHECKED = ["reference/rust"];

/** The crates that the scratch crate depends on, which a block may `use`. */
const CRATES = new Set([
    "std",
    "core",
    "alloc",
    "crate",
    "self",
    "super",
    "surrealdb",
    "surrealdb_types",
    "tokio",
    "serde",
    "serde_json",
    "futures",
    "chrono",
    "thiserror",
    "anyhow",
    "fake",
    "tracing_subscriber",
]);

/**
 * The compiler errors that point at the API an example uses, and the code that
 * does not parse. Any other error, such as an unresolved name, is what a
 * fragment produces when it relies on a declaration from an earlier block.
 *
 * - E0432: an import that does not exist
 * - E0433: a path that does not resolve inside a crate or module
 * - E0425: a function or value that a module does not have
 * - E0599: a method or associated item that the type does not have
 * - E0061: a call with the wrong number of arguments
 * - E0560, E0609: a field that the struct does not have
 * - E0107: the wrong number of generic arguments
 */
const API_ERRORS: { code?: string; message: RegExp }[] = [
    { code: "E0432", message: /./ },
    { code: "E0433", message: /could not find `\w+` in|unresolved import/ },
    {
        code: "E0425",
        message:
            /cannot find (function|value|type|struct|enum|trait|macro) `\w+` in (module|crate)/,
    },
    { code: "E0599", message: /./ },
    { code: "E0061", message: /./ },
    { code: "E0560", message: /./ },
    { code: "E0609", message: /./ },
    { code: "E0107", message: /./ },
    {
        message:
            /^(?:expected|unexpected|mismatched closing|this file contains an unclosed delimiter|unclosed delimiter)/,
    },
];

const args = process.argv.slice(2);
const all = args.includes("--all");
const allErrors = args.includes("--all-errors");
const strict = args.includes("--strict");
const reminder = args.includes("--remind");
const baseArg = args[args.indexOf("--base") + 1];
const base =
    args.includes("--base") && baseArg
        ? baseArg
        : `origin/${process.env.GITHUB_BASE_REF || "main"}`;

function git(...gitArgs: string[]): string {
    return execFileSync("git", gitArgs, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 256 * 1024 * 1024,
    });
}

interface Block {
    /** The page, relative to the repository root. */
    page: string;
    /** The line of the opening fence, from 1. */
    fence: number;
    /** The number of lines of code. */
    lines: number;
    /** The example's file name, without its extension. */
    name: string;
    /** The number of lines the file has before the first line of the block. */
    header: number;
    source: string;
}

function* pagesIn(dir: string): Generator<string> {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;

        if (entry.isDirectory()) yield* pagesIn(path);
        else if (/\.mdx?$/.test(entry.name)) yield path;
    }
}

/** Whether every crate that a block imports is one that the scratch crate has. */
function importsAvailable(code: string): boolean {
    for (const match of code.matchAll(/^\s*(?:pub\s+)?use\s+(?:::)?([A-Za-z_]\w*)/gm)) {
        if (!CRATES.has(match[1])) return false;
    }

    return true;
}

/** The file that holds one block, and the number of lines before the block's first line. */
function build(code: string): { text: string; header: number } {
    if (/\bfn\s+main\s*\(/.test(code)) return { text: `#![allow(warnings)]\n${code}\n`, header: 1 };

    const header = [
        "#![allow(warnings)]",
        "async fn snippet(db: &surrealdb::Surreal<surrealdb::engine::any::Any>) -> Result<(), Box<dyn std::error::Error>> {",
    ];
    const trimmed = code.replace(/\s+$/, "");
    const closed = /[;}]$/.test(trimmed) ? trimmed : `${trimmed};`;

    return {
        text: `${[...header, closed, "Ok(())", "}", "fn main() {}"].join("\n")}\n`,
        header: header.length,
    };
}

/** The code blocks of one page that this check builds. */
function blocksIn(page: string): Block[] {
    const blocks: Block[] = [];
    const rows = readFileSync(join(ROOT, page), "utf8").split("\n");
    let open:
        | { fence: number; checked: boolean; marker: string; indent: number; code: string[] }
        | undefined;

    for (const [index, row] of rows.entries()) {
        const fence = row.match(/^(\s*)(`{3,}|~{3,})(.*)$/);

        if (!open) {
            if (!fence) continue;

            const info = fence[3].trim();
            const [language = "", ...flags] = info.split(/\s+/);

            open = {
                fence: index + 1,
                checked:
                    (language === "rust" || language === "rs") &&
                    !flags.includes("notest") &&
                    !/title="[^"]*Syntax"/.test(info),
                marker: fence[2],
                indent: fence[1].length,
                code: [],
            };
            continue;
        }

        if (fence && fence[2][0] === open.marker[0] && fence[2].length >= open.marker.length) {
            const code = open.code.join("\n");

            if (open.checked && importsAvailable(code)) {
                const slug = page
                    .replace(`${CONTENT}/`, "")
                    .replace(/\.mdx?$/, "")
                    .replace(/[^A-Za-z0-9]/g, "_");
                const built = build(code);

                blocks.push({
                    page,
                    fence: open.fence,
                    lines: open.code.length,
                    name: `${slug}__${open.fence}`,
                    header: built.header,
                    source: built.text,
                });
            }
            open = undefined;
            continue;
        }

        open.code.push(row.startsWith(" ".repeat(open.indent)) ? row.slice(open.indent) : row);
    }

    return blocks;
}

/** The lines of each page the branch added or changed. */
function changedLines(): Map<string, Set<number>> {
    const changed = new Map<string, Set<number>>();
    const mergeBase = git("merge-base", base, "HEAD").trim();
    const diff = git("diff", "-U0", "--diff-filter=AMR", mergeBase, "--", CONTENT);
    let current: string | undefined;

    for (const line of diff.split("\n")) {
        const file = line.match(/^\+\+\+ b\/(.*)$/);

        if (file) {
            current = /\.mdx?$/.test(file[1]) ? file[1] : undefined;
            if (current) changed.set(current, new Set());
            continue;
        }

        const hunk = line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);

        if (hunk && current) {
            const start = Number(hunk[1]);
            const count = hunk[2] === undefined ? 1 : Number(hunk[2]);

            for (let n = start; n < start + count; n++) changed.get(current)?.add(n);
        }
    }

    return changed;
}

const pages = CHECKED.flatMap((dir) => [...pagesIn(`${CONTENT}/${dir}`)]).filter(
    // The framework pages build on web and interface crates that the scratch crate leaves out.
    (page) => !page.includes("/rust/frameworks/"),
);
let touched: Map<string, Set<number>> | undefined;

if (!all) {
    try {
        touched = changedLines();
    } catch {
        console.log(`[rust-snippets] ${base} is not available here, so nothing was checked`);
        process.exit(0);
    }
}

const blocks = pages.flatMap(blocksIn).filter((block) => {
    if (!touched) return true;

    const lines = touched.get(block.page);

    if (!lines) return false;

    for (let n = block.fence; n <= block.fence + block.lines + 1; n++) {
        if (lines.has(n)) return true;
    }

    return false;
});

// In CI this check is not run, because it needs a toolchain, so a change that touches an
// example or the pinned SDK release is reminded to run it locally.
if (reminder) {
    remind({
        label: "Rust",
        command: "check:rust-snippets",
        pages: blocks.map((block) => block.page),
        pin: "scripts/rust-snippets",
        base,
        root: ROOT,
    });
    process.exit(0);
}

if (blocks.length === 0) {
    console.log(`[rust-snippets] no changed Rust SDK examples against ${base}`);
    process.exit(0);
}

// The target folder holds the build cache, so only the sources are replaced.
mkdirSync(OUT, { recursive: true });
copyFileSync(PIN, join(OUT, "Cargo.toml"));
if (existsSync(LOCK)) copyFileSync(LOCK, join(OUT, "Cargo.lock"));
rmSync(EXAMPLES, { recursive: true, force: true });
mkdirSync(EXAMPLES, { recursive: true });

for (const block of blocks) writeFileSync(join(EXAMPLES, `${block.name}.rs`), block.source);

if (!existsSync(join(OUT, "target"))) {
    console.log("[rust-snippets] building the SDK for the first time, which takes a few minutes");
}

const result = spawnSync(
    "cargo",
    ["check", "--examples", "--keep-going", "--message-format=json", "--color=never"],
    {
        cwd: OUT,
        encoding: "utf8",
        maxBuffer: 1024 * 1024 * 1024,
        stdio: ["ignore", "pipe", "inherit"],
    },
);

if (result.error) throw result.error;

const byName = new Map(blocks.map((block) => [`examples/${block.name}.rs`, block]));

interface Finding {
    page: string;
    line: number;
    code: string;
    message: string;
}

interface CompilerMessage {
    reason: string;
    message?: {
        level: string;
        message: string;
        code?: { code: string } | null;
        spans: { file_name: string; line_start: number; is_primary: boolean }[];
    };
}

const findings: Finding[] = [];
const seen = new Set<string>();

for (const row of result.stdout.split("\n")) {
    if (!row.startsWith("{")) continue;

    let parsed: CompilerMessage;

    try {
        parsed = JSON.parse(row);
    } catch {
        continue;
    }

    const message = parsed.message;

    if (parsed.reason !== "compiler-message" || !message || message.level !== "error") continue;

    const span = message.spans.find((entry) => entry.is_primary);
    const block = span && byName.get(span.file_name);

    if (!span || !block) continue;

    const code = message.code?.code ?? "";

    // A fragment that leaves a value as `todo!()` gives it the type `!`, which has no methods.
    if (!allErrors && message.message.includes("for type `!`")) continue;

    if (
        !allErrors &&
        !API_ERRORS.some(
            (entry) =>
                (entry.code ? entry.code === code : !code) && entry.message.test(message.message),
        )
    ) {
        continue;
    }

    // An error in the wrapper, such as a closing brace that an unclosed one in the block leaves unmatched, belongs to the block's last line.
    const line = Math.min(span.line_start - block.header, block.lines);

    if (line < 1) continue;

    const key = `${block.page}:${block.fence + line}:${message.message}`;

    if (seen.has(key)) continue;

    seen.add(key);
    findings.push({
        page: block.page,
        line: block.fence + line,
        code: code || "syntax",
        message: message.message.replace(/\s+/g, " ").slice(0, 220),
    });
}

findings.sort((a, b) => a.page.localeCompare(b.page) || a.line - b.line);

for (const finding of findings) {
    if (process.env.GITHUB_ACTIONS) {
        console.log(
            `::warning file=${finding.page},line=${finding.line},title=${finding.code}::${finding.message}`,
        );
    }

    console.log(`${finding.page}:${finding.line}  ${finding.code}  ${finding.message}`);
}

const scope = all ? "every example" : `${blocks.length} changed examples against ${base}`;

console.log(
    `[rust-snippets] ${scope}${all ? ` (${blocks.length} examples)` : ""}: ${findings.length} ${allErrors ? "errors" : "API errors"}`,
);

if (strict && findings.length > 0) process.exit(1);
