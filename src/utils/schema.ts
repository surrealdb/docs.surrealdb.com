import {
    enum as _enum,
    boolean,
    iso,
    literal,
    number,
    object,
    type output,
    strictObject,
    string,
} from "zod";
import { SECTION_ICONS_NAMES } from "./icons";
import { labFormats, labLanguages, labStages, labTopics } from "./labs";

/**
 * The schema for a page in a content collection.
 */
export const pageSchema = strictObject({
    title: string().optional(),
    description: string().optional(),
    /**
     * The picto a section's card shows on its hub page, such as `@ui/pictoBook`.
     * Set it in a folder's `__category.json`; a group with none shows no icon.
     */
    picto: string().optional(),
    /** The dark-mode counterpart of `picto`, for a logo that has one. */
    pictoDark: string().optional(),
    /**
     * Sort order among siblings. A whole number: to fit a page between two
     * others, move the later siblings up by one rather than using a fraction.
     */
    position: number().int().optional(),
    /**
     * How early this page is offered a description in `llms.txt`.
     *
     * The index lists every page, but only spends descriptions until it hits
     * its size budget, so which pages carry one is a real editorial choice.
     * Ordering is by depth and then alphabetically by URL, which serves the
     * shallow pages well and then decides the rest by first letter - the
     * cutoff currently falls mid-alphabet at depth three, so
     * `/running/installation/beta` loses to pages that happen to start with
     * an earlier letter.
     *
     * A lower number is offered a description sooner; unset sorts after every
     * page that carries one. Setting it on a page shallow enough to be
     * described already changes nothing, so check the generated file before
     * adding one.
     *
     * | Value | Meaning | Rough cap |
     * | --- | --- | --- |
     * | `1` | A stranger's first hour **with one of our surfaces** | ~25 |
     * | `2` | Where a search for a named thing lands: statements, CLI commands, SDK methods | ~50 |
     * | `3` | Section landing pages that depth does not already reach | ~50 |
     *
     * "First hour" is per surface, not one funnel. A reader starting on
     * SurrealDB itself wants install, `surreal db start` and `SELECT`; one
     * starting from Python wants the Python SDK; one evaluating GraphQL wants
     * the GraphQL overview. Each surface earns one entry point, not a path
     * through the whole product.
     *
     * Two rules that are easy to get wrong:
     *
     * - **A prioritised page needs a description of 70 characters or fewer.**
     *   Longer ones are truncated mid-sentence, and a promoted page that
     *   renders as `Use this tutorial to install SurrealDB on Linux or...` is
     *   a worse entry than the complete description it displaced.
     * - **This is zero-sum.** The budget is fixed, so every page promoted
     *   takes a description from another. Promote to change *which* pages are
     *   described, never expecting more of them.
     */
    priority: number().optional(),
    icon: _enum(SECTION_ICONS_NAMES).optional(),
    /**
     * Omit this page or folder from the navigation sidebar.
     *
     * The content is still built, routed, and reachable by URL - this only
     * removes the entry (and, on a `__category`, its whole subtree) from the
     * menu. Use it to park a section that is not ready to be advertised.
     */
    hidden: boolean().optional(),
});

export type PageSchema = output<typeof pageSchema>;

export const labSchema = strictObject({
    title: string(),
    /** Date the item was added, `YYYY-MM-DD`; the listing is newest first. */
    date: iso.date(),
    description: string().optional(),
    url: string().optional(),
    /** Cover image URL. Only the RSS feed uses it; the listing shows no images. */
    image: string().optional(),
    stage: _enum(labStages),
    format: _enum(labFormats),
    author: literal("surrealdb").or(
        object({
            name: string(),
            /** Shown under the name on the card. */
            role: string().optional(),
            /** File name of a photo in `src/assets/img/labs-authors`, without `.jpg`. */
            avatar: string().optional(),
        }),
    ),
    topics: _enum(labTopics).array().default([]),
    languages: _enum(labLanguages).array().optional(),
    /** A code snippet shown on the card and in the RSS feed, highlighted as the first of `languages`. */
    snippet: string().optional(),
});

export type LabSchema = output<typeof labSchema>;
