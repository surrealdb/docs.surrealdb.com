import { Badge, type BadgeProps } from "@mantine/core";

/**
 * The version of a change that has not been released. `bun run check:latest`
 * allows it on the `latest-main` branch only, and the badge reads "Unreleased".
 */
const UNRELEASED_VERSION = "Latest";

export interface SinceProps extends Omit<BadgeProps, "children"> {
    v: string;
    prefix?: string;
}

/**
 * Version badge for markdown content, overriding the identically-styled
 * component from `@surrealdb/ui` for one reason: this one renders as a
 * `span`. The kit's version renders Mantine's default `div`, and markdown
 * places the badge inside a `<p>`, where a `div` is invalid HTML. The
 * browser repairs the nesting while parsing, the repaired DOM no longer
 * matches the server-rendered tree, and React abandons hydration and
 * re-renders every page from scratch (minified error #418) - which is
 * where much of the slow tab-spinner went.
 *
 * The badge shows for every reader, whichever major version they selected,
 * because it records when a feature was added and a reader on a newer version
 * may still want to know that.
 */
export function Since({ v, prefix, ...props }: SinceProps) {
    return (
        <Badge
            component="span"
            variant="light"
            bd={0}
            bg="rgba(from var(--docs-accent) r g b / 0.12)"
            c="var(--docs-accent-text)"
            tt="uppercase"
            size="sm"
            style={{ fontFamily: "var(--mantine-font-family-monospace)" }}
            {...props}
        >
            {v === UNRELEASED_VERSION
                ? "Unreleased"
                : `${prefix !== undefined ? prefix : "Available since: "}${v}`}
        </Badge>
    );
}
