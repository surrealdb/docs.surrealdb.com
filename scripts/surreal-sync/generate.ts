/**
 * Writes the Surreal Sync command reference from the `--help` output of a
 * `surreal-sync` binary.
 *
 *   bun scripts/surreal-sync/generate.ts --release 0.7.0
 *   bun scripts/surreal-sync/generate.ts --release 0.7.0 --binary <path>
 *
 * The binary defaults to the `surreal-sync` on `PATH`. `--release` names the
 * release the binary was built from, which the page states, because the
 * version a binary reports can lag behind its release tag. Every source, every
 * subcommand and every flag comes from the help text, so a flag that a release
 * adds reaches the page on the next run without any change here.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const PAGE = "src/content/reference/surreal-sync/commands.mdx";

/** The loadtest commands are for testing Surreal Sync itself. */
const SKIPPED_COMMANDS = new Set(["help", "loadtest"]);

interface Option {
    name: string;
    short?: string;
    value?: string;
    env?: string;
    default?: string;
    description: string;
}

interface Command {
    path: string[];
    summary: string;
    usage: string;
    options: Option[];
}

const args = process.argv.slice(2);
const option = (name: string) => {
    const at = args.indexOf(name);

    return at >= 0 ? args[at + 1] : undefined;
};

const binary = option("--binary") ?? "surreal-sync";
const release = option("--release");

if (!release) {
    throw new Error("Pass --release with the release the binary was built from, such as 0.7.0");
}

/**
 * Changes to the help text of a flag, applied before it reaches the page. The
 * help is written for the Surreal Sync repository, so a sentence that only
 * concerns embedding the crate as a library is left out, and American
 * spellings take their British form.
 */
const REWRITES: [RegExp, string][] = [
    [/\s*\*\*CLI-only:\*\*[^.]*\./, ""],
    [/auto-detected engine flavor/, "the auto-detected database engine"],
    [/\bflavor\b/g, "variant"],
];

function help(path: string[]): string {
    const run = spawnSync(binary, [...path, "--help"], { encoding: "utf8" });

    if (run.status !== 0) {
        throw new Error(`${binary} ${path.join(" ")} --help failed:\n${run.stderr}`);
    }

    return run.stdout;
}

/** The subcommands a help text lists, with the summary of each. */
function subcommands(text: string): [string, string][] {
    const block = text.split(/^Commands:\n/m)[1];

    if (!block) return [];

    return block
        .split(/\n\n/)[0]
        .split("\n")
        .map((line) => line.match(/^ {2}(\S+)\s+(.*)$/))
        .filter((m): m is RegExpMatchArray => m !== null && !SKIPPED_COMMANDS.has(m[1]))
        .map((m) => [m[1], m[2].trim()]);
}

/** The options of a leaf command, read from its long help. */
function options(text: string): Option[] {
    const block = text.split(/^Options:\n/m)[1] ?? "";
    const result: Option[] = [];
    let current: { head: string; lines: string[] } | undefined;
    const flush = () => {
        if (current) result.push(parseOption(current.head, current.lines));
    };

    for (const line of block.split("\n")) {
        if (/^ {2,6}-/.test(line)) {
            flush();
            current = { head: line.trim(), lines: [] };
        } else if (current) {
            current.lines.push(line.trim());
        }
    }

    flush();

    return result.filter((o) => o.name !== "--help" && o.name !== "--version");
}

function parseOption(head: string, lines: string[]): Option {
    const m = head.match(/^(?:(-\w), )?(--[\w-]+)(?: <([^>]+)>)?(.*)$/);

    if (!m) throw new Error(`Cannot read the option line "${head}"`);

    // A command whose flags have no long help prints each flag on one line,
    // with its description, environment variable and default after the name.
    const prose: string[] = m[4].trim() ? [m[4].trim()] : [];
    const possible: string[] = [];
    let env: string | undefined;
    let def: string | undefined;
    let inPossible = false;

    for (const line of lines) {
        const envMatch = line.match(/^\[env: ([A-Z0-9_]+)=/);
        const defMatch = line.match(/^\[default: (.*)\]$/);
        const valueMatch = line.match(/^- ([\w-]+):?/);

        if (envMatch) env = envMatch[1];
        else if (defMatch) def = defMatch[1];
        else if (line === "Possible values:") inPossible = true;
        else if (inPossible && valueMatch) possible.push(valueMatch[1]);
        else if (inPossible && line && !line.startsWith("-")) continue;
        else if (line && !inPossible) prose.push(line);
    }

    let description = prose.join(" ").replace(/\s+/g, " ").trim();
    const inline = (pattern: RegExp) => {
        const found = description.match(pattern);

        if (found) description = description.replace(found[0], "").trim();

        return found?.[1];
    };

    env ??= inline(/\[env: ([A-Z0-9_]+)=[^\]]*\]/);
    def ??= inline(/\[default: ([^\]]*)\]/);
    possible.push(...(inline(/\[possible values: ([^\]]*)\]/)?.split(", ") ?? []));

    for (const [pattern, replacement] of REWRITES)
        description = description.replace(pattern, replacement).trim();

    if (description && !/[.!?]$/.test(description)) description += ".";
    if (possible.length > 0) {
        description += ` One of ${possible.map((p) => `\`${p}\``).join(", ")}.`;
    }

    return {
        name: m[2],
        short: m[1],
        value: m[3] ? `<${m[3]}>` : undefined,
        env,
        default: def,
        description: description.trim(),
    };
}

function usage(text: string): string {
    const line = text.split("\n").find((l) => l.startsWith("Usage: "));

    return line ? line.slice("Usage: ".length).trim() : "";
}

function walk(path: string[], summary: string): Command[] {
    const text = help(path);
    const children = subcommands(text);

    if (children.length === 0) {
        return [{ path, summary, usage: usage(text), options: options(text) }];
    }

    return children.flatMap(([name, childSummary]) => walk([...path, name], childSummary));
}

const sources = subcommands(help(["from"]));
const commands = sources.flatMap(([name, summary]) => walk(["from", name], summary));

if (commands.length === 0) throw new Error("No commands found in the help output");

/**
 * Options that every command writing to SurrealDB takes with the same
 * description, which the page lists once instead of under every command. A
 * `snapshot` command only reads from its source, so it has none of them.
 */
const key = (o: Option) => JSON.stringify(o);
const writers = commands.filter((c) => c.options.some((o) => o.name === "--surreal-endpoint"));
const shared = writers[0].options.filter((o) =>
    writers.every((c) => c.options.some((p) => key(p) === key(o))),
);
const sharedKeys = new Set(shared.map(key));

function row(o: Option): Record<string, string> {
    const r: Record<string, string> = { name: o.name };

    if (o.short) r.short = o.short;
    if (o.value) r.value = o.value;
    if (o.env) r.env = o.env;
    if (o.default !== undefined && o.default !== "") r.default = o.default;
    r.description = o.description;

    return r;
}

function table(title: string, opts: Option[]): string {
    const rows = opts.map((o) => `\t\t${JSON.stringify(row(o))}`).join(",\n");

    return `<OptionsTable\n\ttitle="${title}"\n\toptions={[\n${rows}\n\t]}\n/>`;
}

const sourceSummary = new Map(sources);
const sections: string[] = [];

for (const [source] of sources) {
    const own = commands.filter((c) => c.path[1] === source);

    sections.push(`## \`${source}\`\n\n${sentence(sourceSummary.get(source) ?? "")}`);

    for (const c of own) {
        const heading = c.path.length > 2 ? `### \`${c.path.slice(2).join(" ")}\`\n\n` : "";
        const summary = c.path.length > 2 ? `${sentence(c.summary)}\n\n` : "";
        const opts = c.options.filter((o) => !sharedKeys.has(key(o)));
        const synopsis = `<Synopsis>\n${c.usage}\n</Synopsis>`;

        sections.push(
            `${heading}${summary}${synopsis}${opts.length > 0 ? `\n\n${table("Options", opts)}` : ""}`,
        );
    }
}

function sentence(text: string): string {
    const trimmed = text.trim();

    if (!trimmed) return "";

    const first = trimmed[0].toUpperCase() + trimmed.slice(1);

    return /[.!?]$/.test(first) ? first : `${first}.`;
}

const page = `---
position: 2
title: Commands
description: "Every Surreal Sync command, with its flags, environment variables and defaults, for each source: MongoDB, Neo4j, PostgreSQL, MySQL, SQL Server, Kafka, CSV, JSON Lines, Snowflake and BigQuery."
---

# Commands

This page lists every \`surreal-sync from\` command in Surreal Sync ${release}, with the flags each one takes. It is generated from the help output of each release. A flag that names an environment variable can be set through that variable instead, and a flag given on the command line takes precedence over it.

## Options for writing to SurrealDB

Every command that writes to SurrealDB takes the following options. A \`snapshot\` command only reads from its source, so it takes none of them.

${table("Options", shared)}

${sections.join("\n\n")}
`;

mkdirSync(dirname(PAGE), { recursive: true });
writeFileSync(PAGE, page);

console.log(
    `[surreal-sync] ${sources.length} sources, ${commands.length} commands, ${shared.length} shared options -> ${PAGE}`,
);
