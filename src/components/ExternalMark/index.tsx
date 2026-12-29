import { Box } from "@mantine/core";
import classes from "./style.module.scss";

/**
 * Whether a link leaves the docs. A full address counts unless it points back
 * into the docs, and a path does not.
 */
export function isExternalHref(href: string | undefined): boolean {
    return !!href && /^https?:\/\//.test(href) && !href.startsWith("https://surrealdb.com/docs");
}

/**
 * The arrow after a link that leaves the docs, the same one that the markdown
 * styles add to links in a page's text. It is decorative, so a screen reader
 * skips it.
 */
export function ExternalMark() {
    return (
        <Box
            component="span"
            className={classes.mark}
            aria-hidden
        >
            {"\u2197"}
        </Box>
    );
}
