/**
 * What each key that SurrealQL reports means, for the generated reference page.
 * The keys come from the binary, so a release that adds one makes
 * `generate.ts` stop until the key has a sentence here.
 *
 * A description is written once for a path and used wherever the path appears.
 * A path under `$session` and `$token` shares the description of the same claim.
 */

const MAP = (what: string, statement: string) =>
    `${what}, as \`${statement}\` statements keyed by name.`;

export const DESCRIPTIONS: Record<string, Record<string, string>> = {
    $session: {
        "$session.ac":
            "Name of the access method the session signed in with, or `NONE` for a system user.",
        "$session.db": "Database the session uses, or `NONE` when none is selected.",
        "$session.exp":
            "Unix time in seconds at which the session expires, or `NONE` if it does not.",
        "$session.id":
            "Unique ID of the session, a UUID. An HTTP request can set it with the `surreal-id` header.",
        "$session.ip": "IP address of the client.",
        "$session.ns": "Namespace the session uses, or `NONE` when none is selected.",
        "$session.or": "Origin of the request, from its `Origin` header, or `NONE`.",
        "$session.rd": "Record that a record user signed in as, or `NONE` for any other user.",
        "$session.tk.AC":
            "Name of the access method that issued the token, or `NONE` for a token that no access method issued.",
        "$session.tk.DB":
            "Database the token was issued for, or `NONE` for a root or namespace user.",
        "$session.tk.ID": "User name of a system user, or the record ID of a record user.",
        "$session.tk.NS": "Namespace the token was issued for, or `NONE` for a root user.",
        "$session.tk.exp": "Unix time in seconds at which the token expires.",
        "$session.tk.iat": "Unix time in seconds at which the token was issued.",
        "$session.tk.iss":
            "Issuer of the token, which is `SurrealDB` for a token that the server issued.",
        "$session.tk.jti": "Unique ID of the token.",
        "$session.tk.nbf": "Unix time in seconds before which the token is not valid.",
    },
    $token: {
        "$token.AC":
            "Name of the access method that issued the token, or `NONE` for a token that no access method issued.",
        "$token.DB": "Database the token was issued for, or `NONE` for a root or namespace user.",
        "$token.ID": "User name of a system user, or the record ID of a record user.",
        "$token.NS": "Namespace the token was issued for, or `NONE` for a root user.",
        "$token.exp": "Unix time in seconds at which the token expires.",
        "$token.iat": "Unix time in seconds at which the token was issued.",
        "$token.iss":
            "Issuer of the token, which is `SurrealDB` for a token that the server issued.",
        "$token.jti": "Unique ID of the token.",
        "$token.nbf": "Unix time in seconds before which the token is not valid.",
    },
    $auth: {
        $auth: "Record ID of the signed-in record user, or `NONE` for a system user. Fields of the record are read with `$auth.field`.",
    },
    $access: {
        $access:
            "Name of the access method the session signed in with, or `NONE` for a system user.",
    },
    "session functions": {
        "session::ac()": "Name of the access method the session signed in with.",
        "session::db()": "Current database.",
        "session::id()": "ID of the session.",
        "session::ip()": "IP address of the client.",
        "session::ns()": "Current namespace.",
        "session::origin()": "Origin of the request.",
        "session::rd()": "Record that the session signed in as.",
        "session::token()": "Claims of the token the session signed in with.",
    },
    "INFO FOR ROOT": {
        accesses: MAP("Access methods defined at the root level", "DEFINE ACCESS"),
        buckets: MAP("File buckets defined at the root level", "DEFINE BUCKET"),
        "config.QUERY_TIMEOUT":
            "Systemwide query timeout set with `ALTER SYSTEM QUERY_TIMEOUT`, or `NONE` if none is set.",
        defaults:
            "Namespace and database that the server generates when it starts, unless `--no-defaults` is set.",
        namespaces: MAP("Namespaces", "DEFINE NAMESPACE"),
        nodes: "Nodes of the cluster, with the time each was last seen and whether it is active.",
        "system.available_parallelism": "Number of threads the server can run in parallel.",
        "system.cpu_usage": "CPU use of the server process, as a percentage.",
        "system.load_average": "Load average of the machine over the last 1, 5 and 15 minutes.",
        "system.memory_allocated": "Bytes of memory that the server has allocated.",
        "system.memory_requested":
            "Bytes of memory that the server has requested from the allocator.",
        "system.memory_usage": "Bytes of memory that the server process uses.",
        "system.physical_cores": "Number of physical CPU cores of the machine.",
        users: MAP("System users at the root level", "DEFINE USER"),
    },
    "INFO FOR NS": {
        accesses: MAP("Access methods defined on the namespace", "DEFINE ACCESS"),
        buckets: MAP("File buckets defined on the namespace", "DEFINE BUCKET"),
        databases: MAP("Databases of the namespace", "DEFINE DATABASE"),
        users: MAP("System users of the namespace", "DEFINE USER"),
    },
    "INFO FOR DB": {
        accesses: MAP("Access methods defined on the database", "DEFINE ACCESS"),
        analyzers: MAP("Analyzers for full-text search", "DEFINE ANALYZER"),
        apis: MAP("Custom API endpoints", "DEFINE API"),
        buckets: MAP("File buckets", "DEFINE BUCKET"),
        compatibility:
            "Compatibility level of the database, which sets how the engine treats behaviour that changed between major versions.",
        configs: MAP("Database configuration, such as the GraphQL endpoint", "DEFINE CONFIG"),
        extensions: MAP("Extensions installed in the database", "DEFINE EXTENSION"),
        functions: MAP("Custom functions", "DEFINE FUNCTION"),
        models: MAP("Machine learning models", "DEFINE MODEL"),
        params: MAP("Global parameters", "DEFINE PARAM"),
        sequences: MAP("Sequences", "DEFINE SEQUENCE"),
        tables: MAP("Tables", "DEFINE TABLE"),
        types: MAP("Custom types", "DEFINE TYPE"),
        users: MAP("System users of the database", "DEFINE USER"),
    },
    "INFO FOR TABLE": {
        events: MAP("Events of the table", "DEFINE EVENT"),
        fields: MAP("Fields of the table", "DEFINE FIELD"),
        indexes: MAP("Indexes of the table", "DEFINE INDEX"),
        lives: "Live queries on the table, keyed by live query ID.",
        "migrations.generation":
            "Generation number of the migration state that the server keeps for the table.",
        "migrations.guaranteed":
            "Migrations that the server treats as applied to every record of the table.",
        "migrations.migrations": "Migrations recorded for the table.",
        tables: MAP("Tables that are views over this table", "DEFINE TABLE ... AS SELECT"),
    },
    "INFO FOR USER": {
        "(result)":
            "The `DEFINE USER` statement of the user, as a string. Password hashes are shown as `[REDACTED]`.",
    },
    "INFO FOR INDEX": {
        "building.active":
            "`true` while a compaction pass over the index runs on the node that answers the statement.",
        "building.armed_shards":
            "For an HNSW or DiskANN index, how many of its 32 pending-write partitions hold writes that compaction has not merged. Other kinds of index report `0`.",
        "building.compacting":
            "`true` while the index holds recent writes that have not been merged into it yet.",
        "building.initial":
            "Number of records indexed by the initial pass of a `CONCURRENTLY` build.",
        "building.pending":
            "Number of writes that arrived while a `CONCURRENTLY` build was running.",
        "building.queued": "`true` when a compaction request for the index waits to be processed.",
        "building.status": "State of the index, which is `ready` once the index can be used.",
        "building.updated": "Number of writes applied to the index after the initial pass.",
    },
};

/** What an operator of a query plan is, by the name the newest plan format gives it. */
export const OPERATORS: Record<string, string> = {};
