/**
 * Type-checks the TypeScript and JavaScript examples of the JavaScript SDK
 * pages against the SDK's own types.
 *
 * An example that calls a method the SDK no longer has, passes the wrong
 * arguments or imports a name that was renamed still looks fine on the page.
 * Nothing runs it, and the page is read by developers and by coding agents that
 * copy it. This check extracts each `ts`, `tsx`, `js` and `javascript` code
 * block, writes it as a module of its own under `generated/js-snippets`, and
 * type-checks all of them in one TypeScript program against the types of the
 * JavaScript SDK. The SDK is the `docs-js-sdk` dependency in `package.json`,
 * an alias of the release that the SDK pages call the latest, so a bump of
 * that dependency holds every example to the new release.
 *
 * An example is a fragment more often than a program: it uses `db` or a
 * variable that an earlier block declared. So each block is checked with a
 * global `db` of type `Surreal`, and by default only the errors that point at
 * the API itself are reported: a missing export or property, an argument of
 * the wrong type, or the wrong number of arguments. `--all-errors` reports
 * everything, including names a fragment never declared.
 *
 * A block that cannot compile on its own, such as one that is deliberately
 * broken or imports a framework that is not installed, takes `notest` in its
 * info string (```` ```ts notest ````). A framework that is not installed is
 * left untyped, so its imports do not fail by themselves.
 *
 * Like `check:content`, it reports the blocks the branch touched and warns
 * instead of failing, so existing examples cause no noise. In CI each finding
 * is an annotation on the page's line. The base is `origin/<GITHUB_BASE_REF>`
 * in a pull request and `origin/main` otherwise, or the ref given with
 * `--base`.
 *
 * It reads the repository and its installed packages only, so it needs no
 * network.
 *
 * Usage:
 *   bun scripts/check-js-snippets.ts               the blocks this branch touched
 *   bun scripts/check-js-snippets.ts --all         every block of the checked pages
 *   bun scripts/check-js-snippets.ts --base REF    the same, against REF
 *   bun scripts/check-js-snippets.ts --all-errors  every error, not only API errors
 *   bun scripts/check-js-snippets.ts --strict      exit 1 when anything is found
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

const ROOT = join(import.meta.dir, "..");
const CONTENT = "src/content";
const OUT = join(ROOT, "generated/js-snippets");

/**
 * The package that supplies the types of `surrealdb`. It is the release the
 * JavaScript SDK pages call the latest, installed under its own name so that
 * the version the repository's other code uses does not decide which API the
 * examples are held to. Bump it with each SDK release.
 */
const SDK_PACKAGE = "docs-js-sdk";

/** The pages whose examples are type-checked, as folders under `src/content`. */
const CHECKED = ["reference/javascript"];

const LANGUAGES: Record<string, string> = {
    ts: "ts",
    typescript: "ts",
    tsx: "tsx",
    js: "js",
    javascript: "js",
    jsx: "jsx",
};

/**
 * The TypeScript errors that point at the API an example uses. Any other error,
 * such as `Cannot find name 'x'`, is what a fragment produces when it relies on
 * a declaration from an earlier block.
 *
 * - 2305: the module has no exported member
 * - 2339, 2551: the property does not exist
 * - 2345: an argument is not assignable to the parameter
 * - 2554, 2555: the wrong number of arguments
 * - 2349, 2351: the expression is not callable or constructable
 * - 2724: the module has no exported member, and a similar one exists
 */
const API_ERRORS = new Set([2305, 2339, 2345, 2349, 2351, 2551, 2554, 2555, 2724]);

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
    extension: string;
    code: string;
    file: string;
}

function* pagesIn(dir: string): Generator<string> {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const path = `${dir}/${entry.name}`;

        if (entry.isDirectory()) yield* pagesIn(path);
        else if (/\.mdx?$/.test(entry.name)) yield path;
    }
}

/** The code blocks of one page that this check compiles. */
function blocksIn(page: string): Block[] {
    const blocks: Block[] = [];
    const rows = readFileSync(join(ROOT, page), "utf8").split("\n");
    let open: { fence: number; extension: string; marker: string; code: string[] } | undefined;

    for (const [index, row] of rows.entries()) {
        const fence = row.match(/^\s*(`{3,}|~{3,})(.*)$/);

        if (!open) {
            if (!fence) continue;

            const [language = "", ...flags] = fence[2].trim().split(/\s+/);
            const extension = LANGUAGES[language];

            open = {
                fence: index + 1,
                extension: extension && !flags.includes("notest") ? extension : "",
                marker: fence[1],
                code: [],
            };
            continue;
        }

        if (fence && fence[1][0] === open.marker[0] && fence[1].length >= open.marker.length) {
            if (open.extension) {
                const slug = page
                    .replace(`${CONTENT}/`, "")
                    .replace(/\.mdx?$/, "")
                    .replace(/\//g, "__");
                const file = join(OUT, `${slug}__${open.fence}.${open.extension}`);

                blocks.push({
                    page,
                    fence: open.fence,
                    lines: open.code.length,
                    extension: open.extension,
                    code: open.code.join("\n"),
                    file,
                });
            }
            open = undefined;
            continue;
        }

        open.code.push(row);
    }

    return blocks;
}

/** The lines of each page the branch added or changed. */
function changedLines(): Map<string, Set<number>> {
    const changed = new Map<string, Set<number>>();
    const mergeBase = git("merge-base", base, "HEAD").trim();
    const staged = git("diff", "-U0", "--diff-filter=AMR", mergeBase, "--", CONTENT);
    let current: string | undefined;

    for (const line of staged.split("\n")) {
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
        console.log(`[js-snippets] ${base} is not available here, so nothing was checked`);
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
    console.log(`[js-snippets] no changed JavaScript SDK examples against ${base}`);
    process.exit(0);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// A fragment may use `db` without declaring it, as most of the SDK pages do.
writeFileSync(
    join(OUT, "shims.d.ts"),
    [
        'import type { Surreal } from "surrealdb";',
        "declare global {",
        "    const db: Surreal;",
        "}",
        "export {};",
        "",
    ].join("\n"),
);

// Every block is a module, so its own declarations never clash with another block's.
for (const block of blocks) writeFileSync(block.file, `${block.code}\nexport {};\n`);

const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    allowJs: true,
    checkJs: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
    baseUrl: ROOT,
    paths: { surrealdb: [`node_modules/${SDK_PACKAGE}`] },
};

const program = ts.createProgram([join(OUT, "shims.d.ts"), ...blocks.map((b) => b.file)], options);
const byFile = new Map(blocks.map((block) => [block.file, block]));

interface Finding {
    page: string;
    line: number;
    code: number;
    message: string;
}

const findings: Finding[] = [];

for (const diagnostic of ts.getPreEmitDiagnostics(program)) {
    const { file, start } = diagnostic;

    if (!file || start === undefined) continue;

    const block = byFile.get(file.fileName);

    if (!block) continue;

    // A framework that is not installed is left untyped.
    if (diagnostic.code === 2307 || diagnostic.code === 7016) continue;

    if (!allErrors && !API_ERRORS.has(diagnostic.code)) continue;

    const { line } = file.getLineAndCharacterOfPosition(start);

    findings.push({
        page: block.page,
        line: block.fence + line + 1,
        code: diagnostic.code,
        message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " ").slice(0, 220),
    });
}

for (const finding of findings) {
    if (process.env.GITHUB_ACTIONS) {
        console.log(
            `::warning file=${finding.page},line=${finding.line},title=TS${finding.code}::${finding.message}`,
        );
    }

    console.log(
        `${relative(ROOT, join(ROOT, finding.page))}:${finding.line}  TS${finding.code}  ${finding.message}`,
    );
}

const scope = all ? "every example" : `${blocks.length} changed examples against ${base}`;
const checked = all ? `${blocks.length} examples` : "";

console.log(
    `[js-snippets] ${scope}${checked ? ` (${checked})` : ""}: ${findings.length} ${allErrors ? "errors" : "API errors"}`,
);

if (strict && findings.length > 0) process.exit(1);
