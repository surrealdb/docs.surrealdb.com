/**
 * Writes the reference page `system-information.mdx` from the history that
 * `generate.ts` keeps. The page lists what the newest release reports, so a
 * release that adds a key changes the page, and CI fails until the change is
 * committed. Every key of a report that is not a `STRUCTURE` variant needs a
 * sentence in `descriptions.ts`, and the script stops when one is missing.
 */
import { join } from "node:path";
import { type History, type Item, presentAt, ROOT } from "./data";
import { DESCRIPTIONS } from "./descriptions";

const PAGE = join(ROOT, "src/content/reference/server/system-information.mdx");

const plural = (word: string) => (word.endsWith("s") ? word : `${word}s`);

/** Types that JSON cannot tell apart from a string, or that are empty in the probe. */
const KIND_OVERRIDES: Record<string, string> = {
    $auth: "record",
    "$session.rd": "record",
    "$session.or": "string",
    "config.QUERY_TIMEOUT": "duration",
};

function kindLabel(kind: string, path = ""): string {
    if (KIND_OVERRIDES[path]) return KIND_OVERRIDES[path];

    if (kind === "map" || kind === "map of strings") return "object";
    if (kind === "null") return "optional";
    if (kind === "number") return "number";
    if (kind.startsWith("array of ")) return `array of ${plural(kind.slice(9))}`;

    return kind;
}

/** A `<Since>` badge for a key that the first release of the history did not have. */
function since(item: Item, history: History): string {
    const first = item.ranges[0]?.[0] ?? 0;

    return first > 0 ? `<Since v="${history.tags[first]?.name}" />` : "";
}

const cell = (text: string) => text.replaceAll("|", "\\|");

function table(rows: string[][], head: string[]): string {
    const lines = [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`];

    for (const row of rows) lines.push(`| ${row.map(cell).join(" | ")} |`);

    return lines.join("\n");
}

/** A test block for a SurrealQL example whose statements only need to succeed. */
function example(statements: string[], title = ""): string {
    const config = statements.map(() => "[[test.results]]\nerror = false\n").join("\n");

    return `\`\`\`surql${title}\n/**[test]\n\n${config}\n*/\n${statements.join("\n")}\n\`\`\``;
}

export async function writePage(history: History) {
    const newest = history.tags.length - 1;
    const version = history.tags[newest]?.name;
    const current = history.items.filter((item) => presentAt(item, newest));
    const inGroup = (group: string) => current.filter((item) => item.group === group);
    const missing: string[] = [];

    function describe(group: string, item: Item): string {
        const text = DESCRIPTIONS[group]?.[item.path];

        if (!text) missing.push(`${group}: ${item.path}`);

        return text ?? "";
    }

    const fieldRows = (group: string, label = (item: Item) => `\`${item.path}\``) =>
        inGroup(group).map((item) => [
            label(item),
            kindLabel(item.kind, item.path),
            `${describe(group, item)}${since(item, history) ? ` ${since(item, history)}` : ""}`.trim(),
        ]);

    const fieldTable = (group: string, label?: (item: Item) => string) =>
        table(fieldRows(group, label), ["Key", "Type", "Description"]);

    const parameters = ["$session", "$auth", "$token", "$access"].filter(
        (group) => inGroup(group).length > 0,
    );
    const gone = [...new Set(history.items.map((item) => item.group))].filter(
        (group) => group.startsWith("$") && inGroup(group).length === 0,
    );

    const functionRows = inGroup("session functions").map((item) => [
        `\`${item.path}\``,
        `${describe("session functions", item)}${since(item, history) ? ` ${since(item, history)}` : ""}`.trim(),
    ]);

    const infoSections = [
        [
            "INFO FOR ROOT",
            "A root user can run it. It reports the namespaces, root users and access methods, the nodes of the cluster and the resources of the machine.",
        ],
        [
            "INFO FOR NS",
            "A root or namespace user can run it. It reports the databases, users and access methods of the namespace in use.",
        ],
        [
            "INFO FOR DB",
            "A root, namespace or database user can run it. It reports what is defined in the database in use.",
        ],
        [
            "INFO FOR TABLE",
            "It reports the fields, indexes, events and views of one table, such as `INFO FOR TABLE person`.",
        ],
        [
            "INFO FOR USER",
            "It returns the `DEFINE USER` statement of one user, such as `INFO FOR USER db_user ON DATABASE`, as a string.",
        ],
        [
            "INFO FOR INDEX",
            "It reports how far the build of one index has got, such as `INFO FOR INDEX name_idx ON person`.",
        ],
    ] as const;

    const infoBlocks = infoSections.map(([group, intro]) => {
        const rows = fieldRows(group);

        return `### \`${group}\`\n\n${intro}\n\n${table(rows, ["Key", "Type", "Description"])}`;
    });

    const structure = [
        "INFO FOR ROOT STRUCTURE",
        "INFO FOR NS STRUCTURE",
        "INFO FOR DB STRUCTURE",
        "INFO FOR TABLE STRUCTURE",
        "INFO FOR USER STRUCTURE",
    ]
        .map((group) => {
            const paths = inGroup(group).map(
                (item) => `${item.path}${since(item, history) ? "" : ""}`,
            );

            return `<Details summary="${group}">\n\n\`\`\`text\n${paths.join("\n")}\n\`\`\`\n\n</Details>`;
        })
        .join("\n\n");

    // Plan operators, with the attributes of each from EXPLAIN and the metrics that EXPLAIN FULL adds
    const operators = inGroup("EXPLAIN").filter((item) => item.kind === "operator");
    const attributes = (group: string, name: string, metrics: boolean) =>
        inGroup(group)
            .filter((item) => item.path.startsWith(`${name}.`))
            .map((item) => item.path.slice(name.length + 1))
            .filter((path) => path.startsWith("metrics.") === metrics)
            .map((path) => `\`${path.replace(/^(attributes|metrics)\./, "")}\``);
    const operatorRows = operators.map((item) => [
        `\`${item.path}\``,
        attributes("EXPLAIN", item.path, false).join(", ") || "none",
        attributes("EXPLAIN FULL", item.path, true).join(", ") || "none",
    ]);

    const goneNote =
        gone.length > 0
            ? ` Earlier releases also had ${gone.map((group) => `\`${group}\``).join(" and ")}, which the [version history](#version-history) shows.`
            : "";

    const page = `---
position: 2
title: System information
description: "Every value SurrealQL reports about the system, the session and query plans: INFO FOR statements, the session parameters and functions, and EXPLAIN output, with the release that first returned each key."
---

# System information

SurrealQL can report on the system it runs on, without any other tool. This page lists every key that the \`INFO FOR\` statements, the session parameters, the \`session::\` functions and \`EXPLAIN\` return in SurrealDB ${version}, and the release that first returned each one. The page is generated from the \`surreal\` binary of each release, so a key that a release adds or removes appears here.

| To | Use | Section |
| --- | --- | --- |
| See who the session signed in as | \`$session\`, \`$auth\`, \`$access\` | [Session parameters](#session-parameters) |
| Read the claims of the token | \`$token\` | [Session parameters](#session-parameters) |
| Get the current namespace, database or session ID | \`session::ns()\`, \`session::db()\`, \`session::id()\` | [Session functions](#session-functions) |
| List namespaces, nodes and the memory in use | \`INFO FOR ROOT\` | [INFO statements](#info-for-root) |
| List the databases of a namespace | \`INFO FOR NS\` | [INFO statements](#info-for-ns) |
| List tables, functions, parameters and other resources | \`INFO FOR DB\` | [INFO statements](#info-for-db) |
| List the fields, indexes and events of a table | \`INFO FOR TABLE\` | [INFO statements](#info-for-table) |
| Check whether an index has finished building | \`INFO FOR INDEX\` | [INFO statements](#info-for-index) |
| See how a query runs | \`EXPLAIN\` | [EXPLAIN output](#explain-output) |
| Check which releases returned a key | The chart | [Version history](#version-history) |

## Session parameters

Every query runs in a session, and the session's parameters hold who is signed in and how. A system user has no record, so \`$auth\` and \`$access\` are \`NONE\` for it. \`$session.tk\` and \`$token\` hold the claims of the token that authenticated the session, and are \`NONE\` for a session that was not authenticated with a token, such as a request with HTTP Basic authentication.${goneNote}

${example(["RETURN $session;"])}

${parameters
    .map((group) => `### \`${group}\`\n\n${fieldTable(group, (item) => `\`${item.path}\``)}`)
    .join("\n\n")}

## Session functions

The \`session::\` functions return the same values as the parameters, one at a time.

${example(["-- Namespace and database of the session, as one value", "{ ns: session::ns(), db: session::db() };"])}

${table(functionRows, ["Function", "Description"])}

## INFO statements

An \`INFO FOR\` statement returns an object whose keys each hold the definitions of one kind of resource, keyed by name. The values are \`DEFINE\` statements as strings. Append \`STRUCTURE\` to get the same information as structured objects.

${example(["DEFINE TABLE person SCHEMAFULL;", "INFO FOR DB;"])}

${infoBlocks.join("\n\n")}

### \`STRUCTURE\` variants

With \`STRUCTURE\`, each resource is an object in an array, and the keys below describe it. Each list shows every key path that the statement returned for a database that defines one of each resource.

${structure}

## EXPLAIN output

\`EXPLAIN\` returns the plan of a query as a tree of operators, and \`EXPLAIN FULL\` runs the query and adds the metrics of each operator.

${example(["DEFINE TABLE person;", "SELECT * FROM person WHERE name = 'a' EXPLAIN;"])}

${table(operatorRows, ["Operator", "Attributes", "Metrics from EXPLAIN FULL"])}

## Version history

The chart shows which releases returned each key, back to 2.0.0. Select a statement, filter by name, and hover a row for its first and last release.

<DemoEmbed title="System information by version" height={780} pages={[{ "label": "System information", "src": "/docs/system-info/history?view=timeline" }]} />

## See also

- [INFO statement](/docs/reference/query-language/statements/info): the syntax, permissions and examples of each \`INFO FOR\` statement.
- [EXPLAIN clause](/docs/reference/query-language/clauses/explain): how to read a query plan.
- [Session functions](/docs/reference/query-language/functions/database-functions/session): the reference for each \`session::\` function.
- [Parameters](/docs/reference/query-language/language-primitives/parameters): the predefined parameters and how to define your own.
`;

    if (missing.length > 0) {
        console.error(
            `These keys need a sentence in scripts/system-info/descriptions.ts:\n  ${missing.join("\n  ")}`,
        );
        process.exit(1);
    }

    await Bun.write(PAGE, page);
    console.log(`${PAGE}: written for ${version}`);
}
