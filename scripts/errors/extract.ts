/**
 * Reads the error model of a release from `surrealdb/types/src/error.rs` in
 * surrealdb/surrealdb: the wire code constants, the kinds (`ErrorDetails`) and
 * the reasons inside each kind, with their fields and doc comments.
 */

export interface Field {
    name: string;
    type: string;
}

export interface Reason {
    kind: string;
    name: string;
    doc: string;
    fields: Field[];
    /** The reason holds another reason, as `NotAllowed` holds `Auth`. */
    nested?: string;
}

export interface Kind {
    name: string;
    doc: string;
}

export interface Code {
    name: string;
    value: number;
}

export interface ErrorModel {
    codes: Code[];
    kinds: Kind[];
    reasons: Reason[];
}

/** The enum that holds the reasons of each kind, by kind name. */
const REASON_ENUMS: Record<string, string> = {
    Validation: "ValidationError",
    Configuration: "ConfigurationError",
    Query: "QueryError",
    Serialization: "SerializationError",
    NotAllowed: "NotAllowedError",
    NotFound: "NotFoundError",
    AlreadyExists: "AlreadyExistsError",
    Connection: "ConnectionError",
    Auth: "AuthError",
};

const clean = (docs: string[]) => docs.join(" ").replace(/\s+/g, " ").trim();

/** The body of `pub enum NAME { ... }`, or null. */
function enumBody(source: string, name: string): string | null {
    const start = source.search(new RegExp(`pub enum ${name}\\b`));
    if (start < 0) return null;
    const open = source.indexOf("{", start);
    let depth = 0;
    for (let i = open; i < source.length; i++) {
        if (source[i] === "{") depth++;
        else if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
    }
    return null;
}

interface Variant {
    name: string;
    doc: string;
    fields: Field[];
    nested?: string;
}

/** Variants of an enum body with their doc comments and named fields. */
function variants(body: string): Variant[] {
    const out: Variant[] = [];
    let docs: string[] = [];
    let current: Variant | null = null;
    let depth = 0;
    for (const raw of body.split("\n")) {
        const line = raw.trim();
        if (depth === 0) {
            if (line.startsWith("///")) {
                docs.push(line.replace(/^\/\/\/\s?/, ""));
                continue;
            }
            if (line === "" || line.startsWith("#[") || line.startsWith("//")) continue;
            const m = line.match(
                /^([A-Z][A-Za-z0-9]*)\s*(?:\((?:Option<)?([A-Za-z0-9]+)>?\))?\s*(\{)?/,
            );
            if (!m) continue;
            current = { name: m[1], doc: clean(docs), fields: [], nested: m[2] };
            docs = [];
            out.push(current);
            if (m[3] && !line.includes("}")) depth = 1;
            continue;
        }
        if (line.startsWith("}")) {
            depth = 0;
            continue;
        }
        const f = line.match(/^(?:pub\s+)?([a-z_][a-z0-9_]*)\s*:\s*([^,]+),?$/);
        if (f && current) current.fields.push({ name: f[1], type: f[2].trim() });
    }
    return out;
}

export function extract(source: string): ErrorModel {
    const codes: Code[] = [];
    for (const m of source.matchAll(/pub const ([A-Z_]+):\s*i64\s*=\s*(-?\d+)/g)) {
        codes.push({ name: m[1], value: Number(m[2]) });
    }

    const kindBody = enumBody(source, "ErrorDetails");
    const kinds = kindBody ? variants(kindBody).map((v) => ({ name: v.name, doc: v.doc })) : [];

    const reasons: Reason[] = [];
    for (const [kind, enumName] of Object.entries(REASON_ENUMS)) {
        const body = enumBody(source, enumName);
        if (!body) continue;
        for (const v of variants(body)) {
            reasons.push({
                kind,
                name: v.name,
                doc: v.doc,
                fields: v.fields,
                ...(v.nested && REASON_ENUMS[v.nested.replace(/Error$/, "")]
                    ? { nested: v.nested.replace(/Error$/, "") }
                    : {}),
            });
        }
    }
    return { codes, kinds, reasons };
}
