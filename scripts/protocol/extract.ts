/**
 * Reads the names a client and a server agree on from the server source of one
 * release: the RPC methods, the CBOR tags, and the HTTP route and experimental
 * feature names that capabilities accept. Each is a plain table in the source,
 * so a pattern reads it without compiling anything.
 */

export interface Method {
    name: string;
    aliases: string[];
}

export interface Tag {
    name: string;
    value: number;
    doc: string;
}

/** `GraphQL` and `QueryStream` are written `graphql` and `query_stream` on the wire. */
const wireName = (variant: string) =>
    variant === "GraphQL" ? "graphql" : variant.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();

/** The strings that `Method::parse` maps to each variant, the canonical one first. */
export function extractMethods(code: string): Method[] {
    const start = code.indexOf("fn parse");
    const body = start >= 0 ? code.slice(start) : code;
    const found = new Map<string, string[]>();

    for (const m of body.matchAll(
        /("[a-z_]+"(?:\s*\|\s*"[a-z_]+")*)\s*=>\s*(?:Self|Method)::(\w+)/g,
    )) {
        const variant = m[2]!;
        if (variant === "Unknown") continue;
        const names = Array.from((m[1] ?? "").matchAll(/"([a-z_]+)"/g), (x) => x[1] ?? "");
        found.set(variant, names);
    }

    return [...found].map(([variant, names]) => {
        const canonical = names.includes(wireName(variant)) ? wireName(variant) : names[0]!;
        return { name: canonical, aliases: names.filter((n) => n !== canonical) };
    });
}

/**
 * The `u64` tag constants of the CBOR converter. A doc comment directly above a
 * constant is its meaning. `resolve` supplies a value that the constant takes
 * from another item, such as the shaped block's tag.
 */
export function extractTags(code: string, resolve: (path: string) => number | undefined): Tag[] {
    const tags: Tag[] = [];
    let doc: string[] = [];

    for (const line of code.split("\n")) {
        const comment = /^\s*\/\/\/ ?(.*)$/.exec(line);
        if (comment) {
            doc.push(comment[1]!);
            continue;
        }
        const c =
            /^\s*(?:pub(?:\([a-z]+\))?\s+)?const\s+_?(TAG_[A-Z0-9_]+):\s*u64\s*=\s*([^;]+);/.exec(
                line,
            );
        if (c) {
            const raw = (c[2] ?? "").trim();
            const value = /^\d+$/.test(raw) ? Number(raw) : resolve(raw);
            if (value !== undefined) tags.push({ name: c[1]!, value, doc: doc.join(" ").trim() });
        }
        doc = [];
    }

    return tags;
}

/** The quoted names in the `FromStr` match of a capabilities enum. */
export function extractTargets(code: string, type: string): string[] {
    const start = code.indexOf(`impl std::str::FromStr for ${type}`);
    if (start < 0) return [];
    const end = code.indexOf("\n}\n", start);
    return [...code.slice(start, end).matchAll(/"([a-z_]+)"\s*(?:\|\s*"[a-z_]+"\s*)*=>/g)].map(
        (m) => m[1]!,
    );
}
