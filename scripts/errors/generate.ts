/**
 * Generates the error reference from the error model of every stable release
 * since 3.0.0, which is when errors gained a kind and reasons.
 *
 *   bun scripts/errors/generate.ts            # the newest stable release only
 *   bun scripts/errors/generate.ts --all      # every stable release
 *
 * The source is a local clone of surrealdb/surrealdb (`~/surrealdb`, or
 * `SURREALDB_REPO`) read with git, and raw.githubusercontent.com when there is
 * no clone. The result is `public/errors/data.json` and the page
 * `src/content/reference/server/error-reference.mdx`.
 */
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

import { ROOT, releaseTags } from "../system-info/data";
import { type Code, type ErrorModel, extract, type Field } from "./extract";

const DATA_FILE = join(ROOT, "public/errors/data.json");
const PAGE = join(ROOT, "src/content/reference/server/error-reference.mdx");
const SOURCE = "surrealdb/types/src/error.rs";
const FIRST = "3.0.0";

interface Entry {
    key: string;
    first: string;
    last: string;
}

interface Data {
    note: string;
    versions: string[];
    kinds: (Entry & { name: string; doc: string })[];
    reasons: (Entry & {
        kind: string;
        name: string;
        doc: string;
        fields: Field[];
        nested?: string;
    })[];
    codes: (Entry & Code)[];
}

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

const cmp = (a: string, b: string) => {
    const [x, y] = [a.split(".").map(Number), b.split(".").map(Number)];
    return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!;
};

function fold(models: [string, ErrorModel][], previous?: Data): Data {
    const versions = [...new Set([...(previous?.versions ?? []), ...models.map(([v]) => v)])].sort(
        cmp,
    );
    const kinds = new Map(previous?.kinds.map((e) => [e.key, e]));
    const reasons = new Map(previous?.reasons.map((e) => [e.key, e]));
    const codes = new Map(previous?.codes.map((e) => [e.key, e]));

    const touch = <T extends Entry>(
        map: Map<string, T>,
        key: string,
        version: string,
        make: () => T,
    ) => {
        const e = map.get(key) ?? make();
        if (cmp(version, e.first) < 0) e.first = version;
        if (cmp(version, e.last) > 0) e.last = version;
        map.set(key, e);
    };

    for (const [version, m] of models) {
        for (const k of m.kinds) {
            touch(kinds, k.name, version, () => ({
                key: k.name,
                first: version,
                last: version,
                ...k,
            }));
            Object.assign(kinds.get(k.name)!, k);
        }
        for (const r of m.reasons) {
            const key = `${r.kind}.${r.name}`;
            touch(reasons, key, version, () => ({ key, first: version, last: version, ...r }));
            Object.assign(reasons.get(key)!, r);
        }
        for (const c of m.codes) {
            touch(codes, c.name, version, () => ({
                key: c.name,
                first: version,
                last: version,
                ...c,
            }));
            Object.assign(codes.get(c.name)!, c);
        }
    }

    return {
        note: "Written by scripts/errors/generate.ts from surrealdb/types/src/error.rs at each stable tag from 3.0.0. first and last are the releases that had the entry.",
        versions,
        kinds: [...kinds.values()],
        reasons: [...reasons.values()],
        codes: [...codes.values()].sort((a, b) => b.value - a.value),
    };
}

const label = (name: string) => {
    const words = name.toLowerCase().split("_").join(" ");
    return words.charAt(0).toUpperCase() + words.slice(1);
};

const since = (e: Entry) => (e.first === FIRST ? "" : ` <Since v="${e.first}" />`);

/** Wire code names as a reader says them; a code without one takes its constant's name. */
const CODE_NAMES: Record<string, string> = {
    PARSE_ERROR: "Parse error",
    INVALID_REQUEST: "Invalid request",
    METHOD_NOT_FOUND: "Method not found",
    METHOD_NOT_ALLOWED: "Method not allowed",
    INVALID_PARAMS: "Invalid parameters",
    LIVE_QUERY_NOT_SUPPORTED: "Live query not supported",
    BAD_LIVE_QUERY_CONFIG: "Bad live query configuration",
    BAD_GRAPHQL_CONFIG: "Bad GraphQL configuration",
    DIALECT_NOT_SUPPORTED: "Dialect not supported",
    INTERNAL_ERROR: "Internal error",
    CLIENT_SIDE_ERROR: "Client-side error",
    INVALID_AUTH: "Invalid authentication",
    QUERY_NOT_EXECUTED: "Query not executed",
    QUERY_TIMEDOUT: "Query timed out",
    QUERY_CANCELLED: "Query cancelled",
    QUERY_TRANSACTION_CONFLICT: "Query transaction conflict",
    THROWN: "Thrown",
    SERIALIZATION_ERROR: "Serialization error",
    DESERIALIZATION_ERROR: "Deserialization error",
};

/** What each kind means, as the page words it. A kind the table lacks takes its doc comment. */
const KIND_MEANINGS: Record<string, string> = {
    Validation: "A parse error, an invalid request or invalid parameters",
    Configuration: "A feature or configuration is not supported",
    Query: "A query timed out, was cancelled or was not executed",
    Serialization: "A value could not be serialised or deserialised",
    NotAllowed: "A permission or authorisation check failed",
    NotFound: "A resource does not exist",
    AlreadyExists: "A resource already exists",
    Connection: "A client-side connection failure",
    Thrown: "A `THROW` statement ran in SurrealQL",
    Internal: "An internal or unexpected failure",
    Context: "A wrapper that carries context around another error",
};

function page(data: Data): string {
    const latest = data.versions[data.versions.length - 1]!;
    const live = <T extends Entry>(list: T[]) => list.filter((e) => e.last === latest);
    const cell = (text: string) => text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|");

    const kindTable = live(data.kinds)
        .map(
            (k) =>
                `| \`${k.name}\`${since(k)} | ${KIND_MEANINGS[k.name] ?? k.doc.replace(/\.$/, "")} |`,
        )
        .join("\n");

    const row = (r: Data["reasons"][number]) => {
        const values = r.nested
            ? "A further reason, listed under Auth reasons"
            : r.fields.map((f) => `\`${f.name}\``).join(", ");

        return `| \`${r.kind}\` | \`${r.name}\`${since(r)} | ${cell(r.doc)} | ${values} |`;
    };
    const order = [...data.kinds.map((k) => k.name), "Auth"];
    const reasons = live(data.reasons).sort(
        (a, b) => order.indexOf(a.kind) - order.indexOf(b.kind),
    );
    const reasonRows = reasons
        .filter((r) => r.kind !== "Auth")
        .map(row)
        .join("\n");
    const authRows = reasons
        .filter((r) => r.kind === "Auth")
        .map(
            (r) =>
                `| \`${r.name}\`${since(r)} | ${cell(r.doc)} | ${r.fields.map((f) => `\`${f.name}\``).join(", ")} |`,
        )
        .join("\n");

    const codeRows = live(data.codes)
        .sort((a, b) => a.value - b.value)
        .map((c) => `| \`${c.value}\` | ${CODE_NAMES[c.name] ?? label(c.name)}${since(c)} |`)
        .join("\n");

    return `---
title: Error kinds and codes
description: Every error kind, reason and wire code that SurrealDB ${latest} returns, with the release that added each one.
position: 6
---

This page lists the kinds, reasons and wire codes of the errors that SurrealDB ${latest} returns. It is generated from the server source at each release since 3.0.0, so it changes when a release adds one. The shape of an error and how to handle it are on [Errors](/docs/reference/server/errors).

## Error kinds

The \`kind\` field of an error is one of these.

| Kind | Meaning |
| --- | --- |
${kindTable}

\`Internal\` is also the kind that a reader assigns to a kind it does not recognise, so code that handles the kinds it needs and treats the rest as internal keeps working against a newer server.

## Reasons

The \`details\` field of a kind names a reason, and a reason with values carries them in its own \`details\`. \`Connection\` errors are raised by an SDK on the client, not sent by the server. \`Thrown\`, \`Internal\` and \`Context\` carry no reason.

| Kind | Reason | Meaning | Values |
| --- | --- | --- | --- |
${reasonRows}

## Auth reasons

A \`NotAllowed\` error with the reason \`Auth\` carries one of these as a further reason.

| Reason | Meaning | Values |
| --- | --- | --- |
${authRows}

## Wire codes

The \`code\` field is a number kept for compatibility with clients written before errors had kinds.

| Code | Name |
| --- | --- |
${codeRows}
`;
}

const args = Bun.argv.slice(2);
const tags = (await releaseTags()).filter((t) => cmp(t.name, FIRST) >= 0);
const selected = args.includes("--all") ? tags : tags.slice(-1);
const previous = (await Bun.file(DATA_FILE).exists())
    ? ((await Bun.file(DATA_FILE).json()) as Data)
    : undefined;

const models: [string, ErrorModel][] = [];
for (const t of selected) models.push([t.name, extract(await source(t.name))]);

const data = fold(models, previous);
await mkdir(join(ROOT, "public/errors"), { recursive: true });
await Bun.write(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`);
await Bun.write(PAGE, page(data));
console.log(
    `${selected.length} release(s): ${data.kinds.length} kinds, ${data.reasons.length} reasons, ${data.codes.length} codes`,
);
