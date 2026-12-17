import { type CollectionMap, getCollection } from "vike-content-collection";
import { COLLECTION_ROUTES } from "./collections";
import { contentHash } from "./content-hash";
import type { NavGroup, NavLink, NavSection } from "./navigation";

/**
 * The content hash of every page, keyed by its URL path without `/docs`, so
 * the sidebar can show which linked pages changed since the reader read them.
 *
 * Hashing every page takes about 100 ms, so production builds the map once per
 * server process. Development builds it once for each request, which reads it
 * several times in one synchronous pass, so edits show at once.
 */
let cache: Map<string, string> | undefined;

function pageHashes(): Map<string, string> {
    if (cache) return cache;

    const hashes = new Map<string, string>();

    for (const { prefix, id } of COLLECTION_ROUTES) {
        for (const entry of getCollection(id as keyof CollectionMap)) {
            if (entry.slug.endsWith("__category")) continue;

            hashes.set(
                `/${[prefix, entry.slug].filter(Boolean).join("/")}`,
                contentHash(entry.content),
            );
        }
    }

    cache = hashes;

    if (process.env.NODE_ENV !== "production") {
        queueMicrotask(() => {
            cache = undefined;
        });
    }

    return hashes;
}

function hashLink(link: NavLink, hashes: Map<string, string>): NavLink {
    return {
        ...link,
        hash: hashes.get(link.path),
        children: link.children?.map((child) => hashLink(child, hashes)),
    };
}

function hashSection(section: NavSection, hashes: Map<string, string>): NavSection {
    return {
        ...section,
        landing: section.landing && hashLink(section.landing, hashes),
        links: section.links.map((link) => hashLink(link, hashes)),
    };
}

/** A copy of a sidebar with each link carrying its page's content hash. */
export function withSectionHashes(sections: NavSection[]): NavSection[] {
    const hashes = pageHashes();

    return sections.map((section) => hashSection(section, hashes));
}

/** A copy of a grouped sidebar with each link carrying its page's content hash. */
export function withGroupHashes(groups: NavGroup[]): NavGroup[] {
    const hashes = pageHashes();

    return groups.map((group) => ({
        ...group,
        landing: group.landing && hashLink(group.landing, hashes),
        links: group.links.map((link) => hashLink(link, hashes)),
        sections: group.sections.map((section) => hashSection(section, hashes)),
    }));
}
