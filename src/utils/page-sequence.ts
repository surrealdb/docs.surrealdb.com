import { COLLECTION_ROUTES } from "./collections";
import {
    buildNavigation,
    buildSectionNavigation,
    findLinkIndex,
    flattenNavigation,
    groupsFromSections,
    type NavGroup,
    type NavLink,
    type NavSection,
    SECTION_HUBS,
} from "./navigation";
import { sectionMenuPaths, withoutSectionHubs } from "./section-hubs";

/** A page that Previous or Next leads to. */
export interface AdjacentPage {
    title: string;
    /** The path without the `/docs` base, as the sidebar writes it. */
    path: string;
    /**
     * Where the page sits when that is not where the reader is, such as
     * `Integrate` or `Agent Memory`. Absent while the page is in the same part.
     */
    context?: string;
}

export interface AdjacentPages {
    prev?: AdjacentPage;
    next?: AdjacentPage;
}

/** One stretch of the reading order: a section of a product, in the order its sidebar lists it. */
interface Segment {
    /** What a link into this segment says about where it leads. */
    context: string;
    pages: () => NavLink[];
}

const hub = (title: string, path: string): NavLink => ({ title, path });

/** A group's pages in sidebar order: its landing page, its rows and the sections under them. */
function groupPages(group: NavGroup): NavLink[] {
    const own: NavSection = { title: group.title, landing: group.landing, links: group.links };

    return flattenNavigation([own, ...group.sections]);
}

/** The pages of a section that shares one sidebar between its collections, such as Learn. */
function sharedSectionPages(section: string): NavLink[] {
    return buildSectionNavigation(
        section,
        COLLECTION_ROUTES.map((route) => route.id),
        sectionMenuPaths(SECTION_HUBS[section]),
    ).flatMap(groupPages);
}

/** The pages of a section that is one collection, such as Agent Memory's Operate. */
function soloSectionPages(collectionId: string): NavLink[] {
    return groupsFromSections(buildNavigation(collectionId)).flatMap(groupPages);
}

/**
 * The reading order of both products: the sections of the database docs in
 * the order of the top bar, then the sections of Agent Memory in the same
 * order. A section starts with its hub page, which the sidebar leaves out.
 */
const SEGMENTS: Segment[] = [
    {
        context: "SurrealDB docs",
        pages: () => flattenNavigation(withoutSectionHubs(buildNavigation("index", ""))),
    },
    {
        context: "Learn",
        pages: () => [hub("Learn", "/learn"), ...sharedSectionPages("learn")],
    },
    {
        context: "Integrate",
        pages: () => [hub("Integrate", "/integrate"), ...sharedSectionPages("integrate")],
    },
    {
        context: "Operate",
        pages: () => [hub("Operate", "/operate"), ...sharedSectionPages("operate")],
    },
    {
        context: "Reference",
        pages: () => [hub("Reference", "/reference"), ...sharedSectionPages("reference")],
    },
    {
        context: "Agent Memory",
        pages: () =>
            flattenNavigation(
                withoutSectionHubs(buildNavigation("agent-memory/index", "agent-memory")),
            ),
    },
    {
        context: "Learn",
        pages: () => [
            hub("Learn", "/agent-memory/learn"),
            ...sharedSectionPages("agent-memory-learn"),
        ],
    },
    {
        context: "Integrate",
        pages: () => [
            hub("Integrate", "/agent-memory/integrate"),
            ...soloSectionPages("agent-memory/integrations"),
        ],
    },
    {
        context: "Operate",
        pages: () => [
            hub("Operate", "/agent-memory/operate"),
            ...soloSectionPages("agent-memory/operate"),
        ],
    },
    {
        context: "Reference",
        pages: () => [
            hub("Reference", "/agent-memory/reference"),
            ...soloSectionPages("agent-memory/reference"),
        ],
    },
];

interface Stop {
    page: NavLink;
    segment: number;
}

let sequence: Stop[] | undefined;

/**
 * Every page of the reading order, once. A page that two sidebars list stays
 * where it first appears.
 *
 * The order is built once in production, because the content does not change
 * while the server runs.
 */
function readingOrder(): Stop[] {
    if (sequence && process.env.NODE_ENV === "production") return sequence;

    const seen = new Set<string>();
    const stops: Stop[] = [];

    for (const [segment, { pages }] of SEGMENTS.entries()) {
        for (const page of pages()) {
            if (seen.has(page.path)) continue;

            seen.add(page.path);
            stops.push({ page, segment });
        }
    }

    sequence = stops;

    return stops;
}

function normalize(pathname: string): string {
    return pathname.replace(/\/$/, "") || "/";
}

/**
 * The pages that Previous and Next lead to from a page.
 *
 * Next follows the reading order through the pages of a collection, then into
 * the next collection of the section, then into the next section, and from
 * the last section of the database docs into Agent Memory. The last page of
 * Agent Memory leads back to the docs home. Previous walks the same order
 * backwards, and the first page has none.
 *
 * A page that is not in the reading order, such as a hidden page, falls back
 * to the neighbours in its own collection's sidebar.
 *
 * @param pathname - The page's path without the `/docs` base.
 * @param navigation - The sidebar of the page's own collection.
 */
export function adjacentPages(pathname: string, navigation: NavSection[]): AdjacentPages {
    const path = normalize(pathname);
    const stops = readingOrder();
    const at = stops.findIndex((stop) => stop.page.path === path);

    if (at !== -1) {
        const current = stops[at];
        const toPage = (stop: Stop): AdjacentPage => ({
            title: stop.page.title,
            path: stop.page.path,
            context: stop.segment === current.segment ? undefined : SEGMENTS[stop.segment].context,
        });

        return {
            prev: at > 0 ? toPage(stops[at - 1]) : undefined,
            next: toPage(stops[(at + 1) % stops.length]),
        };
    }

    const pages = flattenNavigation(navigation);
    const index = findLinkIndex(pages, path);

    if (index === -1) return {};

    return {
        prev: index > 0 ? pages[index - 1] : undefined,
        next: index < pages.length - 1 ? pages[index + 1] : undefined,
    };
}
