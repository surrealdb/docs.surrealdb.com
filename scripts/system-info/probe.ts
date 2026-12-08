/**
 * Runs one `surreal` binary through a fixed set of SurrealQL statements that
 * report on the system, and records which keys each of them returns: the
 * `INFO FOR` statements, the session parameters, the `session::` functions and
 * the plan that `EXPLAIN` returns. Only keys and their types are kept, never
 * values, so a probe gives the same result on every run.
 */
/** Each group maps a key path to the kind of value found there. */
export type Probe = Record<string, Record<string, string>>;

/**
 * The command that runs one release of the database. The `surreal` launcher
 * installs a release beside the default, without changing the default, and
 * runs it with `surreal +VERSION db`.
 */
export function ensureBinary(version: string): string[] {
    const run = Bun.spawnSync(["surreal", `+${version}`, "db", "--version"]);

    if (run.exitCode !== 0) {
        const install = Bun.spawnSync(["surreal", "install", `db@${version}`, "--quiet"]);

        if (install.exitCode !== 0) {
            throw new Error(`surreal install db@${version}: ${install.stderr.toString().trim()}`);
        }
    }

    return ["surreal", `+${version}`, "db"];
}

export function versionOf(command: string[]): string {
    const text = Bun.spawnSync([...command, "--version"]).stdout.toString();
    const match = /(\d+\.\d+\.\d+(?:-[\w.]+)?)/.exec(text);

    if (!match) throw new Error(`${command.join(" ")}: no version in "${text.trim()}"`);

    return match[1] as string;
}

function sparePort(): number {
    const server = Bun.listen({ hostname: "127.0.0.1", port: 0, socket: { data() {} } });
    const port = server.port;

    server.stop(true);

    return port;
}

const WEAK = new Set(["null", "map", "array"]);

function put(out: Record<string, string>, path: string, kind: string) {
    const known = out[path];

    if (known === undefined || (WEAK.has(known) && !WEAK.has(kind))) out[path] = kind;
}

const scalar = (value: unknown) => (value === null ? "null" : typeof value);

/** Records every key path of a value, merging the elements of an array. */
export function flatten(value: unknown, path: string, out: Record<string, string>) {
    if (Array.isArray(value)) {
        if (value.length === 0) return put(out, path, "array");

        for (const element of value) {
            if (element !== null && typeof element === "object" && !Array.isArray(element)) {
                flatten(element, `${path}[]`, out);
            } else {
                put(out, path, `array of ${scalar(element)}`);
            }
        }

        return;
    }

    if (value !== null && typeof value === "object") {
        const entries = Object.entries(value);

        if (entries.length === 0) return put(out, path, "map");

        if (entries.every(([, entry]) => typeof entry === "string")) {
            return put(out, path, "map of strings");
        }

        for (const [key, entry] of entries) flatten(entry, path ? `${path}.${key}` : key, out);

        return;
    }

    put(out, path, scalar(value));
}

/** The operators of a plan and the attributes of each, in either plan format. */
export function flattenPlan(plan: unknown, out: Record<string, string>) {
    if (Array.isArray(plan)) {
        for (const node of plan) flattenPlan(node, out);

        return;
    }

    if (plan === null || typeof plan !== "object") return;

    const node = plan as Record<string, unknown>;
    const name = String(node.operator ?? node.operation ?? "");

    if (!name) return;

    put(out, name, "operator");

    for (const [key, value] of Object.entries(node)) {
        if (["operator", "operation", "children"].includes(key)) continue;

        flatten(value, `${name}.${key}`, out);
    }

    flattenPlan(node.children, out);
}

const SETUP = [
    "DEFINE USER root_user ON ROOT PASSWORD 'secret' ROLES OWNER",
    "DEFINE ACCESS root_jwt ON ROOT TYPE JWT ALGORITHM HS512 KEY 'secret'",
    "DEFINE USER ns_user ON NAMESPACE PASSWORD 'secret' ROLES EDITOR",
    "DEFINE ACCESS ns_jwt ON NAMESPACE TYPE JWT ALGORITHM HS512 KEY 'secret'",
    "DEFINE USER db_user ON DATABASE PASSWORD 'secret' ROLES VIEWER",
    "DEFINE ACCESS account ON DATABASE TYPE RECORD SIGNUP (CREATE user SET email = $email, pass = crypto::argon2::generate($pass)) SIGNIN (SELECT * FROM user WHERE email = $email AND crypto::argon2::compare(pass, $pass)) DURATION FOR SESSION 1h",
    "DEFINE ACCESS db_jwt ON DATABASE TYPE JWT ALGORITHM HS512 KEY 'secret'",
    "DEFINE TABLE person SCHEMAFULL",
    "DEFINE FIELD name ON person TYPE string",
    "DEFINE ANALYZER simple TOKENIZERS blank FILTERS lowercase",
    "DEFINE INDEX name_idx ON person FIELDS name",
    "DEFINE INDEX name_search ON person FIELDS name SEARCH ANALYZER simple BM25",
    "DEFINE EVENT noop ON person WHEN false THEN (RETURN 1)",
    "DEFINE TABLE person_names AS SELECT name FROM person",
    "DEFINE TABLE friend TYPE RELATION IN person OUT person",
    "DEFINE FUNCTION fn::double($value: number) { RETURN $value * 2; }",
    "DEFINE PARAM $site VALUE 'docs'",
    "DEFINE CONFIG GRAPHQL AUTO",
    "DEFINE API '/hello' FOR get THEN { RETURN { status: 200 }; }",
    "DEFINE BUCKET media BACKEND 'memory'",
    "DEFINE SEQUENCE ids",
    "CREATE person:1 SET name = 'a'",
    "CREATE person:2 SET name = 'b'",
    "RELATE person:1->friend->person:2",
];

const INFO: Record<string, string> = {
    "INFO FOR ROOT": "INFO FOR ROOT",
    "INFO FOR NS": "INFO FOR NS",
    "INFO FOR DB": "INFO FOR DB",
    "INFO FOR TABLE": "INFO FOR TABLE person",
    "INFO FOR USER": "INFO FOR USER db_user ON DATABASE",
    "INFO FOR INDEX": "INFO FOR INDEX name_idx ON person",
    "INFO FOR ROOT STRUCTURE": "INFO FOR ROOT STRUCTURE",
    "INFO FOR NS STRUCTURE": "INFO FOR NS STRUCTURE",
    "INFO FOR DB STRUCTURE": "INFO FOR DB STRUCTURE",
    "INFO FOR TABLE STRUCTURE": "INFO FOR TABLE person STRUCTURE",
    "INFO FOR USER STRUCTURE": "INFO FOR USER db_user ON DATABASE STRUCTURE",
};

const PARAMETERS = ["session", "auth", "token", "access", "scope"];

/** Functions of the `session` namespace that a release has had. */
export const SESSION_FUNCTIONS = [
    "ac",
    "db",
    "exp",
    "id",
    "ip",
    "ns",
    "or",
    "origin",
    "rd",
    "sc",
    "token",
];

const EXPLAIN = [
    "SELECT * FROM person",
    "SELECT * FROM person:1",
    "SELECT * FROM person WHERE name = 'a'",
    "SELECT * FROM person WHERE name @@ 'a'",
    "SELECT * FROM person WHERE name = 'a' OR name = 'b'",
    "SELECT * FROM person ORDER BY name LIMIT 1",
    "SELECT * FROM person LIMIT 1 START 1",
    "SELECT count() FROM person GROUP ALL",
    "SELECT name FROM person GROUP BY name",
    "SELECT name FROM person SPLIT name",
    "SELECT ->friend->person FROM person",
    "SELECT * FROM person FETCH name",
];

interface Statement {
    status: string;
    result: unknown;
}

export async function probe(command: string[]): Promise<Probe> {
    const port = sparePort();
    const base = `http://127.0.0.1:${port}`;
    const server = Bun.spawn(
        [
            ...command,
            "start",
            "--user",
            "root",
            "--pass",
            "secret",
            "--bind",
            `127.0.0.1:${port}`,
            "memory",
        ],
        { stdout: "ignore", stderr: "ignore" },
    );
    const json = { "Content-Type": "application/json", Accept: "application/json" };
    const post = async (path: string, body: object) =>
        (await (
            await fetch(base + path, { method: "POST", headers: json, body: JSON.stringify(body) })
        ).json()) as {
            token?: string;
        };
    const sql = async (query: string, token: string): Promise<Statement[]> => {
        const response = await fetch(base + "/sql", {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
                "surreal-ns": "main",
                "surreal-db": "main",
                NS: "main",
                DB: "main",
            },
            body: query,
        });
        const body = (await response.json()) as Statement[] | { details?: string };

        return Array.isArray(body) ? body : [{ status: "ERR", result: body }];
    };
    const out: Probe = {};
    const group = (name: string) => (out[name] ??= {});

    try {
        for (let attempt = 0; attempt < 120; attempt++) {
            if ((await fetch(base + "/health").catch(() => undefined))?.ok) break;
            await Bun.sleep(500);
        }

        const { token: root } = await post("/signin", { user: "root", pass: "secret" });

        if (!root) throw new Error(`${command.join(" ")}: root sign-in failed`);

        // One statement at a time, because a release that lacks one of them must not stop the rest
        for (const statement of SETUP) await sql(statement + ";", root);

        const sessions = [root];
        const credentials = { email: "a@example.com", pass: "secret" };
        const record = await post("/signup", {
            ns: "main",
            db: "main",
            ac: "account",
            ...credentials,
        });

        if (record.token) sessions.push(record.token);

        for (const token of sessions) {
            for (const name of PARAMETERS) {
                const [result] = await sql(`RETURN $${name};`, token);

                if (
                    result?.status === "OK" &&
                    result.result !== null &&
                    result.result !== undefined
                ) {
                    flatten(result.result, `$${name}`, group(`$${name}`));
                }
            }

            for (const name of SESSION_FUNCTIONS) {
                const [result] = await sql(`RETURN session::${name}();`, token);

                if (result?.status === "OK")
                    put(group("session functions"), `session::${name}()`, "function");
            }
        }

        for (const [name, query] of Object.entries(INFO)) {
            const [result] = await sql(query + ";", root);

            if (result?.status === "OK") flatten(result.result, "", group(name));
        }

        for (const query of EXPLAIN) {
            for (const [group_, suffix] of [
                ["EXPLAIN", " EXPLAIN"],
                ["EXPLAIN FULL", " EXPLAIN FULL"],
            ] as const) {
                const [result] = await sql(query + suffix + ";", root);

                if (result?.status === "OK") flattenPlan(result.result, group(group_));
            }
        }
    } finally {
        server.kill();
    }

    // A statement whose whole result is one value, such as `INFO FOR USER`, has no key to name it by
    for (const paths of Object.values(out)) {
        const whole = paths[""];

        if (whole !== undefined) {
            paths["(result)"] = whole;
            Reflect.deleteProperty(paths, "");
        }
    }

    return out;
}
