/**
 * Generates the page of RPC methods, CBOR tags and capability names from the
 * source of every stable release since 2.0.0.
 *
 *   bun scripts/protocol/generate.ts
 *
 * The source is a local clone of surrealdb/surrealdb (`~/surrealdb`, or
 * `SURREALDB_REPO`) read with git. The result is `public/protocol/data.json`
 * and the page `src/content/reference/server/protocol-names-by-version.mdx`.
 * A name that has no sentence in `MEANINGS` stops the run.
 */
import { homedir } from "node:os";
import { join } from "node:path";

import { ROOT, releaseTags } from "../system-info/data";
import { extractMethods, extractTags, extractTargets } from "./extract";

const DATA_FILE = join(ROOT, "public/protocol/data.json");
const PAGE = join(ROOT, "src/content/reference/server/protocol-names-by-version.mdx");
const FIRST = "2.0.0";

const repo = process.env.SURREALDB_REPO ?? join(homedir(), "surrealdb");

/** Where each source lived, newest layout first. */
const PATHS = {
    methods: [
        "surrealdb/rpc/src/method.rs",
        "surrealdb/core/src/rpc/method.rs",
        "core/src/rpc/method.rs",
    ],
    tags: [
        "surrealdb/types/src/cbor/convert.rs",
        "surrealdb/core/src/rpc/format/cbor/convert.rs",
        "core/src/rpc/format/cbor/convert.rs",
    ],
    capabilities: [
        "surrealdb/rpc/src/capabilities/mod.rs",
        "surrealdb/core/src/dbs/capabilities.rs",
        "crates/core/src/dbs/capabilities.rs",
        "core/src/dbs/capabilities.rs",
    ],
};

const show = (version: string, path: string) => {
    const p = Bun.spawnSync(["git", "-C", repo, "show", `v${version}:${path}`]);
    return p.exitCode === 0 ? p.stdout.toString() : undefined;
};

const read = (version: string, paths: string[]) => {
    for (const path of paths) {
        const code = show(version, path);
        if (code !== undefined) return code;
    }
    return undefined;
};

/** The shaped block's tag is a constant of another file. */
const shapedTag = (version: string) => {
    const code = read(version, ["surrealdb/types/src/shaped/mod.rs"]);
    const m = code && /pub const CBOR_TAG: u64 = (\d+);/.exec(code);
    return m ? Number(m[1]) : undefined;
};

interface Entry {
    key: string;
    label: string;
    first: string;
    last: string;
    aliases?: string[];
    value?: number;
}

interface Data {
    note: string;
    versions: string[];
    methods: Entry[];
    tags: Entry[];
    routes: Entry[];
    experimental: Entry[];
}

const cmp = (a: string, b: string) => {
    const [x, y] = [a.split(".").map(Number), b.split(".").map(Number)];
    return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!;
};

const tags = (await releaseTags()).filter((t) => cmp(t.name, FIRST) >= 0);
const versions = tags.map((t) => t.name);

const tables: Record<keyof Omit<Data, "note" | "versions">, Map<string, Entry>> = {
    methods: new Map(),
    tags: new Map(),
    routes: new Map(),
    experimental: new Map(),
};

function touch(
    table: Map<string, Entry>,
    version: string,
    key: string,
    label: string,
    extra: Partial<Entry> = {},
) {
    const e = table.get(key) ?? { key, label, first: version, last: version };
    if (cmp(version, e.first) < 0) e.first = version;
    if (cmp(version, e.last) >= 0) {
        e.last = version;
        e.label = label;
        Object.assign(e, extra);
    }
    table.set(key, e);
}

for (const { name: version } of tags) {
    const methods = read(version, PATHS.methods);
    for (const m of methods ? extractMethods(methods) : []) {
        touch(tables.methods, version, m.name, m.name, { aliases: m.aliases });
    }

    const shaped = shapedTag(version);
    const cbor = read(version, PATHS.tags);
    for (const t of cbor ? extractTags(cbor, () => shaped) : []) {
        touch(tables.tags, version, String(t.value), t.name, { value: t.value });
    }

    const caps = read(version, PATHS.capabilities);
    for (const name of caps ? extractTargets(caps, "RouteTarget") : []) {
        touch(tables.routes, version, name, name);
    }
    for (const name of caps ? extractTargets(caps, "ExperimentalTarget") : []) {
        touch(tables.experimental, version, name, name);
    }
}

const sorted = (table: Map<string, Entry>, by: (e: Entry) => string | number) =>
    [...table.values()].sort((a, b) => {
        const [x, y] = [by(a), by(b)];
        return typeof x === "number" && typeof y === "number"
            ? x - y
            : String(x).localeCompare(String(y));
    });

const data: Data = {
    note: "Written by scripts/protocol/generate.ts from the server source at each stable tag from 2.0.0. first and last are the releases that had the name.",
    versions,
    methods: sorted(tables.methods, (e) => e.first + e.key),
    tags: sorted(tables.tags, (e) => e.value!),
    routes: sorted(tables.routes, (e) => e.key),
    experimental: sorted(tables.experimental, (e) => e.key),
};

await Bun.write(DATA_FILE, `${JSON.stringify(data)}\n`);

// ------------------------------------------------------------------ the page

/** The group order of the methods table, and what each method does. */
const METHODS: Record<string, string> = {
    ping: "Checks that the connection is alive.",
    version: "Returns the version of the server.",
    use: "Selects or unsets the namespace and database of the session.",
    info: "Returns the record of the signed-in record user.",
    reset: "Clears the session's authentication, namespace, database, parameters and live queries.",
    signup: "Signs up a record user and returns its tokens.",
    signin: "Signs in a root, namespace, database or record user and returns its tokens.",
    authenticate: "Authenticates the session with a token.",
    refresh: "Exchanges a refresh token for a new pair of tokens.",
    revoke: "Revokes a refresh token.",
    invalidate: "Ends the authentication of the session.",
    query: "Runs SurrealQL statements.",
    run: "Calls a built-in, custom or extension function by name.",
    gql: "Runs an ISO GQL query.",
    graphql: "Runs a GraphQL request.",
    pgsql: "Runs PostgreSQL statements.",
    mysql: "Runs MySQL statements.",
    select: "Reads records from a table or a single record.",
    create: "Creates a record with a random or a given id.",
    insert: "Inserts one or several records into a table.",
    insert_relation: "Inserts relation records into a table.",
    relate: "Creates a relation between two records.",
    update: "Replaces the content of records.",
    upsert: "Replaces the content of records, creating a record that does not exist.",
    merge: "Merges data into records.",
    patch: "Applies JSON Patch operations to records.",
    delete: "Deletes the records of a table or a single record.",
    set: "Defines a parameter on the session.",
    unset: "Removes a parameter from the session.",
    live: "Starts a live query on a table.",
    kill: "Stops a live query.",
    attach: "Registers a session with an id on the connection.",
    sessions: "Lists the sessions that `attach` registered.",
    detach: "Removes a session that `attach` registered.",
    begin: "Starts a manual transaction.",
    commit: "Commits a manual transaction.",
    cancel: "Cancels a manual transaction.",
    query_stream: "Runs SurrealQL statements and streams the results.",
    query_cancel: "Cancels a running `query_stream`.",
};

/** The section of the RPC page that documents a method, where its anchor differs from its name. */
const ANCHORS: Record<string, string> = { set: "let" };

const TAGS: Record<number, string> = {
    0: "A datetime as an RFC 3339 text string.",
    6: "The `NONE` value.",
    7: "A table name, as text.",
    8: "A record id, as text or as an array of its table and key.",
    9: "A UUID as text.",
    10: "A decimal as text.",
    12: "A datetime as an array of seconds and nanoseconds.",
    13: "A duration as text.",
    14: "A duration as an array of seconds and nanoseconds.",
    15: "Reserved, and unused.",
    37: "A UUID as 16 bytes.",
    49: "A range, as an array of its two bounds.",
    50: "An inclusive range bound.",
    51: "An exclusive range bound.",
    55: "A file pointer, as an array of its bucket and key.",
    56: "A set, as an array of its values.",
    57: "A shaped block, accepted in requests only.",
    88: "A geometry point.",
    89: "A geometry line.",
    90: "A geometry polygon.",
    91: "A geometry multipoint.",
    92: "A geometry multiline.",
    93: "A geometry multipolygon.",
    94: "A geometry collection.",
    100: "A date as an integer count of days since the epoch. Sent by `cbor.2`.",
    180: "An `i8` number. Sent by `cbor.2`.",
    181: "A `u8` number. Sent by `cbor.2`.",
    182: "An `i16` number. Sent by `cbor.2`.",
    183: "A `u16` number. Sent by `cbor.2`.",
    184: "An `i32` number. Sent by `cbor.2`.",
    185: "A `u32` number. Sent by `cbor.2`.",
    186: "A `u64` number. Sent by `cbor.2`.",
    187: "An `f16` number. Sent by `cbor.2`.",
    188: "An `f32` number. Sent by `cbor.2`.",
    189: "A time as unsigned nanoseconds since midnight. Sent by `cbor.2`.",
    190: "A timestamp as an array of seconds and nanoseconds since the epoch. Sent by `cbor.2`.",
    191: "An interval as an array of months, days and microseconds. Sent by `cbor.2`.",
    192: "A big decimal as text. Sent by `cbor.2`.",
    193: "A regex as the text of its pattern. Sent by `cbor.2`.",
};

const ROUTES: Record<string, string> = {
    health: "`GET /health` and the gRPC `Health` call.",
    version: "`GET /version`.",
    import: "`POST /import`.",
    export: "`POST /export`.",
    kvexport: "The experimental `/kvexport` raw keyspace export.",
    signin: "`POST /signin`.",
    signup: "`POST /signup`.",
    key: "The `/key` table and record endpoints.",
    sql: "`POST /sql`.",
    gql: "`POST /gql`, and the `gql` dialect on the Postgres and MySQL listeners.",
    graphql: "`POST /graphql`.",
    api: "Endpoints that `DEFINE API` creates.",
    bucket: "The `/bucket` file routes.",
    mcp: "The MCP server endpoint.",
    rpc: "The HTTP `/rpc` endpoint.",
    sync: "The internal sync endpoint.",
    ml: "The `/ml` model routes of SurrealML.",
    postgres: "The Postgres wire protocol listener.",
    mysql: "The MySQL wire protocol listener.",
};

const EXPERIMENTAL: Record<string, string> = {
    record_references: "Record references, with the `REFERENCE` clause and `<~` lookups.",
    graphql: "GraphQL.",
    bearer_access: "Bearer access methods.",
    define_api: "`DEFINE API`.",
    files: "File buckets.",
    surrealism: "Surrealism extensions.",
    gql: "ISO GQL.",
    kvexport: "The raw keyspace export.",
};

const newest = versions.at(-1)!;
const since = (e: Entry) => (e.first === FIRST ? "" : ` <Since v="${e.first}" />`);
const gone = (e: Entry, phrase = "Removed in") => {
    if (e.last === newest) return "";
    const next = versions[versions.indexOf(e.last) + 1];
    return ` ${phrase} ${next}.`;
};

function need(kind: string, names: string[], meanings: Record<string | number, string>) {
    const missing = names.filter((n) => !(n in meanings));
    if (missing.length > 0) {
        throw new Error(
            `${kind} without a sentence in scripts/protocol/generate.ts: ${missing.join(", ")}`,
        );
    }
}

need(
    "RPC methods",
    data.methods.map((e) => e.key),
    METHODS,
);
need(
    "CBOR tags",
    data.tags.map((e) => String(e.value)),
    TAGS,
);
need(
    "Route names",
    data.routes.map((e) => e.key),
    ROUTES,
);
need(
    "Experimental names",
    data.experimental.map((e) => e.key),
    EXPERIMENTAL,
);

const ORDER = Object.keys(METHODS);
const methodRows = [...data.methods]
    .sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key))
    .map((e) => {
        const name = `[\`${e.key}\`](/docs/reference/protocols/rpc-protocol#${ANCHORS[e.key] ?? e.key})`;
        const also = e.aliases?.length
            ? ` Also accepted as ${e.aliases.map((a) => `\`${a}\``).join(", ")}.`
            : "";
        return `| ${name}${since(e)} | ${METHODS[e.key]}${also}${gone(e)} |`;
    });

const tagRows = data.tags.map(
    (e) => `| ${e.value} | \`${e.label}\`${since(e)} | ${TAGS[e.value!]}${gone(e)} |`,
);
const routeRows = data.routes.map(
    (e) => `| \`${e.key}\`${since(e)} | ${ROUTES[e.key]}${gone(e)} |`,
);
const experimentalRows = data.experimental.map(
    (e) => `| \`${e.key}\`${since(e)} | ${EXPERIMENTAL[e.key]}${gone(e, "Not accepted from")} |`,
);

const page = `---
title: Protocol names by version
description: Every RPC method, CBOR tag, HTTP route name and experimental feature name that SurrealDB ${newest} knows, with the release that added each one and the release that removed it.
position: 7
---

This page lists the names that a client and a server agree on, in every stable release from ${FIRST}: the [RPC methods](/docs/reference/protocols/rpc-protocol), the CBOR tags of the [CBOR protocol](/docs/reference/protocols/cbor-protocol), and the names that a [capability](/docs/learn/security/authorization/capabilities) takes. It is generated from the server source at each release, so it changes when a release adds or removes a name. An SDK can compare it with its own list to see what a server release changed.

## RPC methods

The \`method\` field of an RPC request holds one of these names. A name that is not in this table gets a \`method not found\` error. The methods marked websocket-only on the RPC protocol page are not served over HTTP.

| Method | Meaning |
| --- | --- |
${methodRows.join("\n")}

## CBOR tags

A CBOR value that SurrealDB sends or accepts carries one of these tags when its type has no plain CBOR form. The table lists the tags that the converter of each release names, so a tag marked removed is one that the converter no longer names.

| Tag | Constant | Meaning |
| --- | --- | --- |
${tagRows.join("\n")}

## Capability names

A capability flag takes a name to allow or deny. A name that a release does not know is rejected at startup.

### HTTP route names

| Name | Covers |
| --- | --- |
${routeRows.join("\n")}

### Experimental feature names

| Name | Feature |
| --- | --- |
${experimentalRows.join("\n")}
`;

await Bun.write(PAGE, page);
console.log(
    `${DATA_FILE}: ${data.methods.length} methods, ${data.tags.length} tags, ${data.routes.length} routes, ${data.experimental.length} experimental names over ${versions.length} releases`,
);
