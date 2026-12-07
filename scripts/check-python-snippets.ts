/**
 * Type-checks the Python examples of the Python SDK pages against the SDK's
 * own types.
 *
 * An example that calls a method the SDK does not have, passes the wrong
 * arguments or imports a name that was renamed still looks fine on the page.
 * Nothing runs it, and the page is read by developers and by coding agents that
 * copy it. This check extracts each `python` code block, writes it as a module
 * of its own under `generated/python-snippets`, and type-checks all of them
 * with Pyright against the Python SDK. The SDK is the version pinned in
 * `scripts/python-snippets/requirements.txt`, which is the release that the
 * SDK pages describe, so a bump of that pin holds every example to the new
 * release. The SDK is installed into `generated/python-sdk` the first time, and
 * again when the pin changes, with `python3 -m pip`.
 *
 * An example is a fragment more often than a program: it awaits at the top
 * level, or uses `db` without creating it. So each block is placed inside an
 * `async def`, and it is given a `db` of the SDK's blocking WebSocket connection, or its
 * async WebSocket connection where the block awaits, because the examples that
 * use a feature that only WebSocket connections have, such as a session or a
 * live query, assume one. By default only the errors that point at the API itself
 * are reported: an attribute or import the SDK does not have, an argument of
 * the wrong type, or a call with the wrong arguments. `--all-errors` reports
 * everything, including names a fragment never defined.
 *
 * A block that cannot run or type-check on its own takes `notest` in its info
 * string (```` ```python notest ````).
 *
 * Like `check:js-snippets`, it reports the blocks the branch touched and warns
 * instead of failing, so existing examples cause no noise. In CI each finding
 * is an annotation on the page's line. The base is `origin/<GITHUB_BASE_REF>`
 * in a pull request and `origin/main` otherwise, or the ref given with
 * `--base`.
 *
 * It needs Python 3 with `pip` to install the SDK, and no network once the SDK
 * is installed.
 *
 * Usage:
 *   bun scripts/check-python-snippets.ts               the blocks this branch touched
 *   bun scripts/check-python-snippets.ts --all         every block of the checked pages
 *   bun scripts/check-python-snippets.ts --base REF    the same, against REF
 *   bun scripts/check-python-snippets.ts --all-errors  every error, not only API errors
 *   bun scripts/check-python-snippets.ts --strict      exit 1 when anything is found
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const CONTENT = "src/content";
const OUT = join(ROOT, "generated/python-snippets");
const SDK_DIR = join(ROOT, "generated/python-sdk");
const REQUIREMENTS = join(ROOT, "scripts/python-snippets/requirements.txt");
const PYRIGHT = join(ROOT, "node_modules/.bin/pyright");

/** The pages whose examples are type-checked, as folders under `src/content`. */
const CHECKED = ["reference/python"];

/**
 * The Pyright rules that point at the API an example uses, and the code that
 * does not parse. Any other rule, such as `reportUndefinedVariable`, is what a
 * fragment produces when it relies on a declaration from an earlier block.
 *
 * - `reportAttributeAccessIssue`: an attribute, method or import the SDK does not have
 * - `reportCallIssue`: a call with the wrong number or names of arguments
 * - `reportArgumentType`: an argument of the wrong type
 * - `syntax`: Python that does not parse, such as a signature in a `python` fence
 */
const API_RULES = new Set([
    "reportAttributeAccessIssue",
    "reportCallIssue",
    "reportArgumentType",
    "syntax",
]);

/**
 * What a query returns is the SDK's `Value`, a union of about thirty types, and
 * Pyright reports a use of it once for each member that lacks the attribute or
 * the index. That is a result that has not been narrowed, not a call the SDK
 * rejects, so an attribute error that Pyright repeats for this many classes at
 * one place is left out, and so is an argument error about indexing.
 */
const UNION_MEMBERS = 5;
const INDEXING = /__getitem__|SupportsIndex|slice\[/;

/**
 * A `dict[str, str]` is refused where `dict[str, Value]` is wanted, because a
 * dictionary's value type is invariant. The call works, so that is a limit of
 * the SDK's annotations and not a mistake in the example.
 */
const INVARIANT = /is invariant|is not assignable to "dict\[str, Value\]"/;

/**
 * An argument that is a query result which has not been narrowed, or a value
 * that may be `None`, such as `db.token`. A real program checks it first, and
 * an example leaves that out.
 */
const UNNARROWED = /^Argument of type "(?:Value\b|[^"]*\| None")/;

const args = process.argv.slice(2);
const all = args.includes("--all");
const allErrors = args.includes("--all-errors");
const strict = args.includes("--strict");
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
    code: string;
    /** The block as the page writes it, without the wrapper. */
    source: string;
    file: string;
    /** The number of lines the generated module has before the first line of the block. */
    header: number;
}

function* pagesIn(dir: string): Generator<string> {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;

        if (entry.isDirectory()) yield* pagesIn(path);
        else if (/\.mdx?$/.test(entry.name)) yield path;
    }
}

/** The module that holds one block: a `db`, and the block inside an `async def`. */
function wrap(code: string): { text: string; header: number } {
    const asynchronous = /\bawait\b|\basync\b/.test(code);
    const header = [
        "from surrealdb import AsyncWsSurrealConnection as _AsyncConnection",
        "from surrealdb import BlockingWsSurrealConnection as _BlockingConnection",
        "",
        `db: ${asynchronous ? "_AsyncConnection" : "_BlockingConnection"}`,
        "",
        "",
        "async def _snippet() -> None:",
    ];
    // A tab becomes four spaces, so that the block's indentation agrees with the wrapper's.
    const body = code
        .split("\n")
        .map((line) => (line.trim() ? `    ${line.replace(/\t/g, "    ")}` : ""));

    return { text: `${[...header, ...body].join("\n")}\n`, header: header.length };
}

/** The code blocks of one page that this check compiles. */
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

            const [language = "", ...flags] = fence[3].trim().split(/\s+/);

            open = {
                fence: index + 1,
                checked: (language === "python" || language === "py") && !flags.includes("notest"),
                marker: fence[2],
                indent: fence[1].length,
                code: [],
            };
            continue;
        }

        if (fence && fence[2][0] === open.marker[0] && fence[2].length >= open.marker.length) {
            if (open.checked) {
                const slug = page
                    .replace(`${CONTENT}/`, "")
                    .replace(/\.mdx?$/, "")
                    .replace(/[/-]/g, "_");
                const code = open.code.join("\n");
                const wrapped = wrap(code);
                const file = join(OUT, `${slug}__${open.fence}.py`);

                blocks.push({
                    page,
                    fence: open.fence,
                    lines: open.code.length,
                    code: wrapped.text,
                    source: code,
                    file,
                    header: wrapped.header,
                });
            }
            open = undefined;
            continue;
        }

        // A block indented inside a list or a tab keeps its text, minus the fence's indent.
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

let sdkNames: Set<string> | undefined;

/** Every function, method and attribute name that the installed SDK defines. */
function definedBySdk(): Set<string> {
    if (sdkNames) return sdkNames;

    sdkNames = new Set();

    const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, entry.name);

            if (entry.isDirectory()) walk(path);
            else if (entry.name.endsWith(".py")) {
                for (const match of readFileSync(path, "utf8").matchAll(
                    /^\s*(?:async\s+def|def|class)\s+(\w+)|^\s*(?:self\.)?(\w+)\s*(?::[^=\n]+)?=/gm,
                )) {
                    sdkNames?.add(match[1] ?? match[2]);
                }
            }
        }
    };

    walk(join(SDK_DIR, "surrealdb"));

    return sdkNames;
}

/** Install the pinned SDK into `generated/python-sdk`, unless that pin is installed already. */
function installSdk(): void {
    const pin = readFileSync(REQUIREMENTS, "utf8");
    const marker = join(SDK_DIR, ".pin");

    if (existsSync(marker) && readFileSync(marker, "utf8") === pin) return;

    rmSync(SDK_DIR, { recursive: true, force: true });
    mkdirSync(SDK_DIR, { recursive: true });
    execFileSync(
        "python3",
        [
            "-m",
            "pip",
            "install",
            "--quiet",
            "--disable-pip-version-check",
            "--target",
            SDK_DIR,
            "-r",
            REQUIREMENTS,
        ],
        { cwd: ROOT, stdio: ["ignore", "inherit", "inherit"] },
    );
    writeFileSync(marker, pin);
}

const pages = CHECKED.flatMap((dir) => [...pagesIn(`${CONTENT}/${dir}`)]);
let touched: Map<string, Set<number>> | undefined;

if (!all) {
    try {
        touched = changedLines();
    } catch {
        console.log(`[python-snippets] ${base} is not available here, so nothing was checked`);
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

if (blocks.length === 0) {
    console.log(`[python-snippets] no changed Python SDK examples against ${base}`);
    process.exit(0);
}

installSdk();

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

for (const block of blocks) writeFileSync(block.file, block.code);

writeFileSync(
    join(OUT, "pyrightconfig.json"),
    JSON.stringify({
        include: ["."],
        extraPaths: [SDK_DIR],
        pythonVersion: "3.13",
        typeCheckingMode: "basic",
        reportMissingImports: "none",
        reportMissingModuleSource: "none",
    }),
);

interface PyrightDiagnostic {
    file: string;
    message: string;
    rule?: string;
    range: { start: { line: number; character: number } };
}

let report: { generalDiagnostics: PyrightDiagnostic[] };

try {
    report = JSON.parse(
        execFileSync(PYRIGHT, ["--outputjson", "-p", join(OUT, "pyrightconfig.json")], {
            cwd: ROOT,
            encoding: "utf8",
            maxBuffer: 256 * 1024 * 1024,
        }),
    );
} catch (error) {
    // Pyright exits 1 when it reports errors, with the report on standard output.
    const stdout = (error as { stdout?: string }).stdout;

    if (!stdout) throw error;

    report = JSON.parse(stdout);
}

const byFile = new Map(blocks.map((block) => [block.file, block]));

interface Finding {
    page: string;
    line: number;
    rule: string;
    message: string;
}

const findings: Finding[] = [];

/** How many classes Pyright names for the same attribute at the same place. */
const classesAt = new Map<string, number>();
const attributeSite = (diagnostic: PyrightDiagnostic) => {
    const attribute = diagnostic.message.match(/attribute "([^"]+)"/)?.[1];

    return attribute
        ? `${diagnostic.file}:${diagnostic.range.start.line}:${diagnostic.range.start.character}:${attribute}`
        : undefined;
};

for (const diagnostic of report.generalDiagnostics) {
    const site = attributeSite(diagnostic);

    if (site) classesAt.set(site, (classesAt.get(site) ?? 0) + 1);
}

for (const diagnostic of report.generalDiagnostics) {
    const block = byFile.get(diagnostic.file);
    const rule = diagnostic.rule ?? "syntax";

    if (!block) continue;

    if (!allErrors && !API_RULES.has(rule)) continue;

    if (!allErrors) {
        const site = attributeSite(diagnostic);

        if (site && (classesAt.get(site) ?? 0) >= UNION_MEMBERS) continue;
        if (INDEXING.test(diagnostic.message)) continue;
        if (INVARIANT.test(diagnostic.message)) continue;
        if (UNNARROWED.test(diagnostic.message)) continue;

        // An attribute that some other class of the SDK defines is a type that
        // was not narrowed, such as `Surreal(url)` standing for a WebSocket or
        // an HTTP connection. Only a name that the SDK lacks altogether is
        // reported.
        const attribute = diagnostic.message.match(/attribute "([^"]+)"/)?.[1];

        if (attribute && definedBySdk().has(attribute)) continue;
    }

    // A block that sits before the first line of the code, such as the shim, has no page line.
    const line = diagnostic.range.start.line + 1 - block.header;

    if (line < 1) continue;

    findings.push({
        page: block.page,
        line: block.fence + line,
        rule,
        message: diagnostic.message.replace(/\s+/g, " ").slice(0, 220),
    });
}

// The SDK defines a module-level `__getattr__` when its optional engine is not
// installed, which makes Pyright accept any name in `from surrealdb import ...`.
// So the names that a block imports from the package are checked against the
// installed package itself.
const imported: { block: Block; name: string; line: number }[] = [];

for (const block of blocks) {
    for (const match of block.source.matchAll(
        /^[ \t]*from\s+surrealdb\s+import\s+(\([^)]*\)|[^\n]+)/gm,
    )) {
        const line = block.source.slice(0, match.index).split("\n").length;
        const list = match[1].replace(/#[^\n]*/g, "").replace(/[()\n]/g, " ");

        for (const entry of list.split(",")) {
            const name = entry
                .trim()
                .split(/\s+as\s+/)[0]
                ?.trim();

            if (name && /^\w+$/.test(name)) imported.push({ block, name, line });
        }
    }
}

if (imported.length > 0) {
    const names = [...new Set(imported.map((entry) => entry.name))];
    const missing = new Set<string>(
        JSON.parse(
            execFileSync(
                "python3",
                [
                    "-c",
                    "import json, sys, surrealdb; print(json.dumps([n for n in json.load(sys.stdin) if not hasattr(surrealdb, n)]))",
                ],
                {
                    cwd: ROOT,
                    encoding: "utf8",
                    input: JSON.stringify(names),
                    env: { ...process.env, PYTHONPATH: SDK_DIR },
                },
            ),
        ),
    );

    for (const entry of imported) {
        if (!missing.has(entry.name)) continue;

        findings.push({
            page: entry.block.page,
            line: entry.block.fence + entry.line,
            rule: "unknownImport",
            message: `The package surrealdb has no ${entry.name}`,
        });
    }
}

findings.sort((a, b) => a.page.localeCompare(b.page) || a.line - b.line);

for (const finding of findings) {
    if (process.env.GITHUB_ACTIONS) {
        console.log(
            `::warning file=${finding.page},line=${finding.line},title=${finding.rule}::${finding.message}`,
        );
    }

    console.log(`${finding.page}:${finding.line}  ${finding.rule}  ${finding.message}`);
}

const scope = all ? "every example" : `${blocks.length} changed examples against ${base}`;

console.log(
    `[python-snippets] ${scope}${all ? ` (${blocks.length} examples)` : ""}: ${findings.length} ${allErrors ? "errors" : "API errors"}`,
);

if (strict && findings.length > 0) process.exit(1);
