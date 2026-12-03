/**
 * Compiles the Go examples of the Go SDK pages against the SDK.
 *
 * An example that calls a function the SDK does not have, passes the wrong
 * arguments or names a type that was renamed still looks fine on the page.
 * Nothing runs it, and the page is read by developers and by coding agents that
 * copy it. This check extracts each `go` code block, writes it as a package of
 * its own under `generated/go-snippets`, and builds them all with the Go
 * compiler against the SDK release pinned in `scripts/go-snippets/go.mod`,
 * which is the release that the SDK pages describe. A bump of that pin holds
 * every example to the new release. The build needs Go on the path, and the
 * module download once for each pin.
 *
 * An example is a fragment more often than a program: it uses `db` or a
 * variable that an earlier block declared, and it has no `package` line, no
 * imports and no `main`. So a block with a `package` line is built as it is,
 * and any other block gets a `package main`, the imports for the packages it
 * names (`surrealdb.`, `models.`, `context.` and so on), a few package-level
 * variables (`ctx`, `db`) and its statements inside `func main()`, while its
 * `func`, `type`, `const` and `import` declarations stay at the top level.
 *
 * By default only the errors that point at the API itself are reported: a
 * package-qualified name that does not exist, a field or method the type does
 * not have, the wrong number of arguments, an argument of the wrong type, and
 * code that does not parse. `--all-errors` reports everything, including the
 * names a fragment never declared. `declared and not used` and
 * `imported and not used` are never reported, because a fragment has both.
 *
 * A block titled `Syntax` is a signature, not an example, and is not built. A
 * block that cannot compile on its own, such as old code in a migration guide,
 * takes `notest` in its info string (```` ```go notest ````).
 *
 * Like `check:python-snippets`, it reports the blocks the branch touched and
 * warns instead of failing, so existing examples cause no noise. In CI each
 * finding is an annotation on the page's line. The base is
 * `origin/<GITHUB_BASE_REF>` in a pull request and `origin/main` otherwise, or
 * the ref given with `--base`.
 *
 * Usage:
 *   bun scripts/check-go-snippets.ts               the blocks this branch touched
 *   bun scripts/check-go-snippets.ts --all         every block of the checked pages
 *   bun scripts/check-go-snippets.ts --base REF    the same, against REF
 *   bun scripts/check-go-snippets.ts --all-errors  every error, not only API errors
 *   bun scripts/check-go-snippets.ts --strict      exit 1 when anything is found
 *   bun scripts/check-go-snippets.ts --remind      warn that this check should be run, and run nothing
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
const OUT = join(ROOT, "generated/go-snippets");
const PIN = join(ROOT, "scripts/go-snippets");

/** The pages whose examples are built, as folders under `src/content`. */
const CHECKED = ["reference/golang"];

const SDK = "github.com/surrealdb/surrealdb.go/v2";

/** The package that each qualifier in a fragment stands for, as an import path. */
const IMPORTS: Record<string, string> = {
    surrealdb: SDK,
    models: `${SDK}/pkg/models`,
    connection: `${SDK}/pkg/connection`,
    constants: `${SDK}/pkg/constants`,
    logger: `${SDK}/pkg/logger`,
    rews: `${SDK}/contrib/rews`,
    surrealql: `${SDK}/contrib/surrealql`,
    context: "context",
    errors: "errors",
    fmt: "fmt",
    json: "encoding/json",
    log: "log",
    os: "os",
    slog: "log/slog",
    strings: "strings",
    sync: "sync",
    time: "time",
    uuid: "github.com/gofrs/uuid",
};

/**
 * The compiler errors that point at the API an example uses, and the code that
 * does not parse. Any other error, such as an undefined variable, is what a
 * fragment produces when it relies on a declaration from an earlier block.
 */
const API_ERRORS = [
    /^undefined: \w+\.\w+/,
    /undefined \(type .* has no field or method/,
    /^not enough arguments in call to/,
    /^too many arguments in call to/,
    /^cannot use .* as .* value in (argument to|assignment|return statement|variable declaration)/,
    /^cannot infer /,
    /does not satisfy/,
    /^syntax error/,
];

/** Errors that every fragment has, which are never reported. */
const FRAGMENT_ERRORS = [/declared and not used/, /imported and not used/];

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
    /** The directory of the package this block becomes, relative to `OUT`. */
    dir: string;
    source: string;
}

function* pagesIn(dir: string): Generator<string> {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;

        if (entry.isDirectory()) yield* pagesIn(path);
        else if (/\.mdx?$/.test(entry.name)) yield path;
    }
}

/** A line of a block, with its number in the block, from 1. */
type Line = [number, string];

/**
 * Split a fragment into its top-level declarations and its statements. A
 * declaration starts a line at the top level with `func`, `type`, `const`,
 * `import` or `var (`, and runs to the end of its braces or parentheses.
 */
function split(code: string): { imports: Line[]; declarations: Line[]; statements: Line[] } {
    const imports: Line[] = [];
    const declarations: Line[] = [];
    const statements: Line[] = [];
    let depth = 0;
    let target = statements;

    for (const [index, line] of code.split("\n").entries()) {
        if (depth === 0) {
            target = /^import\b/.test(line)
                ? imports
                : /^(func|type|const)\b|^var\s*\(/.test(line)
                  ? declarations
                  : statements;
        }

        target.push([index + 1, line]);

        const bare = line.replace(/"(?:[^"\\]|\\.)*"|`[^`]*`|'(?:[^'\\]|\\.)*'|\/\/.*$/g, "");

        for (const char of bare) {
            if (char === "{" || char === "(") depth++;
            else if (char === "}" || char === ")") depth--;
        }

        if (depth < 0) depth = 0;
    }

    return { imports, declarations, statements };
}

/** The qualifiers of imported packages that the code already imports. */
function importedNames(code: string): Set<string> {
    const names = new Set<string>();

    for (const match of code.matchAll(/^\s*(?:import\s+)?(?:(\w+)\s+)?"([^"]+)"\s*$/gm)) {
        names.add(
            match[1] ??
                match[2]
                    .split("/")
                    .filter((part) => !/^v\d+$/.test(part))
                    .pop() ??
                "",
        );
    }

    return names;
}

/**
 * The lines of the file that holds one block. A `//line` directive in front of
 * each run of the block's own lines makes the compiler report the line in the
 * block, so the order of the declarations and statements in the file does not
 * matter.
 */
function build(code: string, dir: string): string {
    if (/^package\s+\w+/m.test(code)) return `${code}\n`;

    const { imports, declarations, statements } = split(code);
    const already = importedNames(code);
    const declaresCtx = /\bctx\b/.test(code) && !/\bctx\s*(:=|,\s*\w+\s*:=)/.test(code);
    const declaresDb = /\bdb\b/.test(code) && !/\bdb\s*(:=|,\s*\w+\s*:=)|\bvar\s+db\b/.test(code);
    const needed = Object.keys(IMPORTS).filter(
        (name) =>
            !already.has(name) &&
            (new RegExp(`(^|[^\\w.])${name}\\.\\w`).test(code) ||
                (name === "context" && declaresCtx) ||
                (name === "surrealdb" && declaresDb)),
    );
    const out: string[] = [
        "package main",
        "",
        "import (",
        ...needed.map((name) => `\t"${IMPORTS[name]}"`),
        ")",
        "",
    ];
    const emit = (lines: Line[]) => {
        let previous = -1;

        for (const [number, text] of lines) {
            if (number !== previous + 1) out.push(`//line ${dir}/main.go:${number}`);

            out.push(text);
            previous = number;
        }
    };

    emit(imports);
    out.push(
        "",
        "var (",
        ...(declaresCtx ? ["\tctx context.Context"] : []),
        ...(declaresDb ? ["\tdb  *surrealdb.DB"] : []),
        ")",
        "",
    );
    emit(declarations);
    out.push("", "func main() {");
    emit(statements);
    out.push("}", "");

    return out.join("\n");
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
                    (language === "go" || language === "golang") &&
                    !flags.includes("notest") &&
                    !/title="Syntax"/.test(info),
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
                    .replace(/[^A-Za-z0-9]/g, "_");
                const dir = `${slug}__${open.fence}`;

                blocks.push({
                    page,
                    fence: open.fence,
                    lines: open.code.length,
                    dir,
                    source: build(open.code.join("\n"), dir),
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

const pages = CHECKED.flatMap((dir) => [...pagesIn(`${CONTENT}/${dir}`)]);
let touched: Map<string, Set<number>> | undefined;

if (!all) {
    try {
        touched = changedLines();
    } catch {
        console.log(`[go-snippets] ${base} is not available here, so nothing was checked`);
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
        label: "Go",
        command: "check:go-snippets",
        pages: blocks.map((block) => block.page),
        pin: "scripts/go-snippets",
        base,
        root: ROOT,
    });
    process.exit(0);
}

if (blocks.length === 0) {
    console.log(`[go-snippets] no changed Go SDK examples against ${base}`);
    process.exit(0);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
copyFileSync(join(PIN, "go.mod"), join(OUT, "go.mod"));
if (existsSync(join(PIN, "go.sum"))) copyFileSync(join(PIN, "go.sum"), join(OUT, "go.sum"));

for (const block of blocks) {
    mkdirSync(join(OUT, block.dir), { recursive: true });
    writeFileSync(join(OUT, block.dir, "main.go"), block.source);
}

// `-gcflags=-e` lifts the limit of ten errors for each package, and `-o` names a
// directory so that a single `main` package does not write a binary over its own folder.
const result = spawnSync("go", ["build", "-gcflags=-e", "-o", ".bin/", "./..."], {
    cwd: OUT,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    env: { ...process.env, GOFLAGS: "-mod=mod" },
});

if (result.error) throw result.error;

const byDir = new Map(blocks.map((block) => [block.dir, block]));

interface Finding {
    page: string;
    line: number;
    message: string;
}

const findings: Finding[] = [];

for (const row of `${result.stderr}\n${result.stdout}`.split("\n")) {
    const match = row.match(/^(?:\.\/)?([^/:]+)\/main\.go:(\d+)(?::(\d+))?: (.*)$/);

    if (!match) continue;

    const [, dir, line, , message] = match;
    const block = byDir.get(dir);

    if (!block) continue;
    if (FRAGMENT_ERRORS.some((pattern) => pattern.test(message))) continue;
    if (!allErrors && !API_ERRORS.some((pattern) => pattern.test(message))) continue;

    findings.push({
        page: block.page,
        line: block.fence + Number(line),
        message: message.replace(/\s+/g, " ").slice(0, 220),
    });
}

findings.sort((a, b) => a.page.localeCompare(b.page) || a.line - b.line);

for (const finding of findings) {
    if (process.env.GITHUB_ACTIONS) {
        console.log(
            `::warning file=${finding.page},line=${finding.line},title=go::${finding.message}`,
        );
    }

    console.log(`${finding.page}:${finding.line}  ${finding.message}`);
}

const scope = all ? "every example" : `${blocks.length} changed examples against ${base}`;

console.log(
    `[go-snippets] ${scope}${all ? ` (${blocks.length} examples)` : ""}: ${findings.length} ${allErrors ? "errors" : "API errors"}`,
);

if (strict && findings.length > 0) process.exit(1);
