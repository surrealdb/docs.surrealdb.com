import { Box } from "@mantine/core";
import classes from "./style.module.scss";

/**
 * Whether a link leaves surrealdb.com. A full address counts unless it points to
 * surrealdb.com or one of its subdomains, such as the docs or SurrealDB Studio,
 * and a path does not. This matches the selector in DocMarkdown's styles.
 */
export function isExternalHref(href: string | undefined): boolean {
    return (
        !!href &&
        /^https?:\/\//.test(href) &&
        !/^https?:\/\/([a-z0-9-]+\.)*surrealdb\.com([/:?#]|$)/.test(href)
    );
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
