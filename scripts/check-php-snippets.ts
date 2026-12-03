/**
 * Analyses the PHP examples of the PHP SDK pages against the SDK.
 *
 * An example that calls a method the SDK does not have, passes the wrong
 * arguments or names a class that was renamed still looks fine on the page.
 * Nothing runs it, and the page is read by developers and by coding agents that
 * copy it. This check extracts each `php` code block, writes it as a file of a
 * scratch project under `generated/php-snippets`, and runs PHPStan on all of
 * them with the SDK release pinned in `scripts/php-snippets/composer.json` and
 * its `composer.lock`, which is the release that the SDK pages describe. A
 * bump of that pin holds every example to the new release.
 *
 * PHP and Composer run in the `composer:2` Docker image, so only Docker has to
 * be installed. The first run pulls the image and installs the SDK with
 * Composer, and the install is kept in `generated/php-snippets/vendor` until
 * the pin changes. The analysis assumes PHP 8.4, the lowest version that the SDK
 * allows, whichever PHP the image has.
 *
 * An example is a fragment: it has no opening tag, it uses `$db` without
 * creating it, and its `use` lines may sit in another block of the same page.
 * So each block is placed inside a function that takes `Surreal $db`, and the
 * `use` lines of every block of the page are placed at the top of the file.
 * By default only the errors that point at the API itself are reported: a class
 * of the SDK that does not exist, a method, property or constant that a class
 * does not have, an argument that does not exist or is of the wrong type, the
 * wrong number of arguments, and code that does not parse. `--all-errors`
 * reports everything, including variables and classes that a fragment never
 * declared.
 *
 * A block titled `Syntax`, `Constructor`, `Factories`, `Methods` or
 * `Properties` is a signature, not an example, and is not analysed. A block that cannot run on
 * its own takes `notest` in its info string (```` ```php notest ````).
 *
 * Like `check:python-snippets`, it reports the blocks the branch touched and
 * warns instead of failing, so existing examples cause no noise. In CI each
 * finding is an annotation on the page's line. The base is
 * `origin/<GITHUB_BASE_REF>` in a pull request and `origin/main` otherwise, or
 * the ref given with `--base`.
 *
 * Usage:
 *   bun scripts/check-php-snippets.ts               the blocks this branch touched
 *   bun scripts/check-php-snippets.ts --all         every block of the checked pages
 *   bun scripts/check-php-snippets.ts --base REF    the same, against REF
 *   bun scripts/check-php-snippets.ts --all-errors  every error, not only API errors
 *   bun scripts/check-php-snippets.ts --strict      exit 1 when anything is found
 *   bun scripts/check-php-snippets.ts --remind      warn that this check should be run, and run nothing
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
const OUT = join(ROOT, "generated/php-snippets");
const SRC = join(OUT, "src");
const PIN = join(ROOT, "scripts/php-snippets");
const IMAGE = "composer:2";

/** The pages whose examples are analysed, as folders under `src/content`. */
const CHECKED = ["reference/php/v2", "reference/php/versions"];

/** The namespace of the SDK, which a class has to be in to be reported as missing. */
const SDK_NAMESPACE = "SurrealDB\\SDK\\";

const SIGNATURE_TITLE =
    /title="(Syntax|Constructors?( and factor(y|ies))?|Factor(y|ies)|Methods|Properties)"/;

/**
 * The PHPStan errors that point at the API an example uses. Any other error,
 * such as an undefined variable, is what a fragment produces when it relies on
 * a declaration from an earlier block.
 */
const API_IDENTIFIERS = new Set([
    "method.notFound",
    "staticMethod.notFound",
    "property.notFound",
    "staticProperty.notFound",
    "classConstant.notFound",
    "arguments.count",
    "argument.type",
    "argument.unknown",
    "new.noConstructor",
    "enum.caseNotFound",
]);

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
    /** The file's name, without its extension. */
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

interface Raw {
    fence: number;
    checked: boolean;
    code: string[];
}

/** Every `php` block of a page, with whether this check analyses it. */
function rawBlocks(page: string): Raw[] {
    const blocks: Raw[] = [];
    const rows = readFileSync(join(ROOT, page), "utf8").split("\n");
    let open: (Raw & { marker: string; indent: number }) | undefined;

    for (const [index, row] of rows.entries()) {
        const fence = row.match(/^(\s*)(`{3,}|~{3,})(.*)$/);

        if (!open) {
            if (!fence) continue;

            const info = fence[3].trim();
            const [language = "", ...flags] = info.split(/\s+/);

            open = {
                fence: index + 1,
                checked:
                    language === "php" && !flags.includes("notest") && !SIGNATURE_TITLE.test(info),
                marker: fence[2],
                indent: fence[1].length,
                code: [],
            };
            continue;
        }

        if (fence && fence[2][0] === open.marker[0] && fence[2].length >= open.marker.length) {
            if (open.code.length > 0 || open.checked) {
                blocks.push({ fence: open.fence, checked: open.checked, code: open.code });
            }
            open = undefined;
            continue;
        }

        open.code.push(row.startsWith(" ".repeat(open.indent)) ? row.slice(open.indent) : row);
    }

    return blocks;
}

const USE_LINE = /^use\s+(?!\()[^;]+;\s*$/;

/** The short name that a `use` line makes available: its alias, or the last part of its path. */
function shortName(line: string): string {
    const alias = line.match(/\bas\s+(\w+)\s*;/);

    return alias?.[1] ?? line.replace(/;\s*$/, "").split("\\").pop()?.trim() ?? line;
}

/**
 * The `use` lines for one block: its own, and then those of the other blocks of
 * the page that do not give a name another meaning, because a migration page
 * imports two classes called `Surreal`.
 */
function importsFor(own: string[], page: string[]): string[] {
    const names = new Set(own.map(shortName));
    const lines = [...own];

    for (const line of page) {
        const name = shortName(line);

        if (lines.includes(line) || names.has(name)) continue;

        names.add(name);
        lines.push(line);
    }

    return lines;
}

/** The code blocks of one page that this check analyses. */
function blocksIn(page: string): Block[] {
    const raw = rawBlocks(page);
    const pageImports = [
        ...new Set(raw.flatMap((block) => block.code.filter((line) => USE_LINE.test(line)))),
    ];
    const slug = page
        .replace(`${CONTENT}/`, "")
        .replace(/\.mdx?$/, "")
        .replace(/[^A-Za-z0-9]/g, "_");

    return raw
        .filter((block) => block.checked)
        .map((block) => {
            const name = `${slug}__${block.fence}`;

            // A full file is analysed as it is.
            if (block.code.some((line) => line.startsWith("<?php"))) {
                return {
                    page,
                    fence: block.fence,
                    lines: block.code.length,
                    name,
                    header: 0,
                    source: `${block.code.join("\n")}\n`,
                };
            }

            // `use` lines are only valid at the top of a file, so the block's own become blank
            // lines and the page's go in the header, which keeps the line numbers of the block.
            const body = block.code.map((line) => (USE_LINE.test(line) ? "" : line));
            const own = block.code.filter((line) => USE_LINE.test(line));
            const header = [
                "<?php",
                ...importsFor(own, pageImports),
                "function snippet(\\SurrealDB\\SDK\\Surreal $db): void",
                "{",
            ];

            return {
                page,
                fence: block.fence,
                lines: block.code.length,
                name,
                header: header.length,
                source: `${[...header, ...body, "}"].join("\n")}\n`,
            };
        });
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

/**
 * An argument error that a fragment causes, not the API. The argument is a
 * class that the fragment never imported or a placeholder that the page never
 * defines, which PHPStan names without a namespace, or it is a generic type
 * with a literal parameter, such as `RecordId<'person'>` where
 * `RecordId<string>` is wanted, which the SDK's annotations do not declare as
 * covariant.
 */
function fragmentArgument(message: string): boolean {
    const given = message.match(/, (.*) given\.$/)?.[1] ?? "";

    return /<'/.test(given) || given.split(/[^\w\\]+/).some((token) => /^[A-Z]\w*$/.test(token));
}

/** Run a command in the image, with the scratch project mounted as the working folder. */
function docker(command: string[], options: { inherit?: boolean } = {}) {
    const user =
        process.getuid?.() === undefined
            ? []
            : ["--user", `${process.getuid()}:${process.getgid?.()}`];

    return spawnSync(
        "docker",
        [
            "run",
            "--rm",
            ...user,
            "-e",
            "COMPOSER_HOME=/tmp/composer",
            "-v",
            `${OUT}:/app`,
            "-w",
            "/app",
            IMAGE,
            ...command,
        ],
        {
            encoding: "utf8",
            maxBuffer: 256 * 1024 * 1024,
            stdio: options.inherit ? ["ignore", "inherit", "inherit"] : ["ignore", "pipe", "pipe"],
        },
    );
}

/** Install the pinned SDK and PHPStan with Composer, unless that pin is installed already. */
function install(): void {
    const pin = ["composer.json", "composer.lock"]
        .map((file) => (existsSync(join(PIN, file)) ? readFileSync(join(PIN, file), "utf8") : ""))
        .join("\n");
    const marker = join(OUT, ".pin");

    if (
        existsSync(join(OUT, "vendor")) &&
        existsSync(marker) &&
        readFileSync(marker, "utf8") === pin
    ) {
        return;
    }

    console.log("[php-snippets] installing the SDK with Composer, which takes a minute");
    rmSync(join(OUT, "vendor"), { recursive: true, force: true });

    const result = docker(["composer", "install", "--no-interaction", "--no-progress"], {
        inherit: true,
    });

    if (result.status !== 0) throw new Error("composer install failed");

    writeFileSync(marker, pin);
}

const pages = CHECKED.flatMap((dir) => [...pagesIn(`${CONTENT}/${dir}`)]);
let touched: Map<string, Set<number>> | undefined;

if (!all) {
    try {
        touched = changedLines();
    } catch {
        console.log(`[php-snippets] ${base} is not available here, so nothing was checked`);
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
        label: "PHP",
        command: "check:php-snippets",
        pages: blocks.map((block) => block.page),
        pin: "scripts/php-snippets",
        base,
        root: ROOT,
    });
    process.exit(0);
}

if (blocks.length === 0) {
    console.log(`[php-snippets] no changed PHP SDK examples against ${base}`);
    process.exit(0);
}

mkdirSync(OUT, { recursive: true });

for (const file of ["composer.json", "composer.lock"]) {
    if (existsSync(join(PIN, file))) copyFileSync(join(PIN, file), join(OUT, file));
}

install();

rmSync(SRC, { recursive: true, force: true });
mkdirSync(SRC, { recursive: true });

for (const block of blocks) writeFileSync(join(SRC, `${block.name}.php`), block.source);

writeFileSync(
    join(OUT, "phpstan.neon"),
    [
        "parameters:",
        "    level: 5",
        "    phpVersion: 80400",
        "    paths:",
        "        - src",
        "    reportUnmatchedIgnoredErrors: false",
        "",
    ].join("\n"),
);

/**
 * PHPStan analyses nothing while any file fails to parse, so a file that does
 * not parse is reported for that and left out of the analysis that follows.
 */
function analyse() {
    const result = docker([
        "php",
        "vendor/bin/phpstan",
        "analyse",
        "--no-progress",
        "--error-format=json",
        "--memory-limit=2G",
        "-c",
        "phpstan.neon",
    ]);

    if (result.error) throw result.error;

    return result;
}

interface PhpstanMessage {
    message: string;
    line: number | null;
    identifier?: string | null;
}

const messages: Record<string, PhpstanMessage[]> = {};

for (let round = 0; round < 8; round++) {
    const result = analyse();
    let files: Record<string, { messages: PhpstanMessage[] }>;

    try {
        files = (JSON.parse(result.stdout) as { files?: typeof files }).files ?? {};
    } catch {
        console.error(result.stdout);
        console.error(result.stderr);
        throw new Error("PHPStan did not give a report");
    }

    let broken = 0;

    for (const [file, entry] of Object.entries(files)) {
        messages[file] = entry.messages;

        if (entry.messages.some((message) => message.identifier === "phpstan.parse")) {
            rmSync(join(SRC, file.replace("/app/src/", "")), { force: true });
            broken++;
        }
    }

    if (broken === 0) break;
}

const byName = new Map(blocks.map((block) => [`/app/src/${block.name}.php`, block]));

interface Finding {
    page: string;
    line: number;
    code: string;
    message: string;
}

const findings: Finding[] = [];

for (const [file, fileMessages] of Object.entries(messages)) {
    const block = byName.get(file);

    if (!block) continue;

    for (const message of fileMessages) {
        const identifier = message.identifier ?? "";
        const parse = identifier === "" || identifier === "phpstan.parse";
        const missingClass =
            identifier === "class.notFound" && message.message.includes(SDK_NAMESPACE);

        if (!allErrors && !parse && !missingClass && !API_IDENTIFIERS.has(identifier)) continue;
        if (!allErrors && identifier === "argument.type" && fragmentArgument(message.message))
            continue;

        // An error in the wrapper belongs to the block's last line.
        const line = Math.min((message.line ?? 1) - block.header, block.lines);

        if (line < 1) continue;

        findings.push({
            page: block.page,
            line: block.fence + line,
            code: identifier || "syntax",
            message: message.message.replace(/\s+/g, " ").slice(0, 220),
        });
    }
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
    `[php-snippets] ${scope}${all ? ` (${blocks.length} examples)` : ""}: ${findings.length} ${allErrors ? "errors" : "API errors"}`,
);

if (strict && findings.length > 0) process.exit(1);
