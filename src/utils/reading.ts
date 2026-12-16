import { useSyncExternalStore } from "react";

/**
 * Which pages a reader has read, kept in their own browser only. Each page's
 * entry holds its content hash at the time it was read, keyed by its URL path
 * without `/docs`, the path the sidebar links use.
 */
const STORAGE_PREFIX = "docs-reading:";

/** Fired on `window` when this tab records a page as read or unread. */
const READING_EVENT = "docs:reading";

function storageKey(path: string): string {
    return STORAGE_PREFIX + (path.replace(/\/+$/, "") || "/");
}

/** The hash the page at `path` had when the reader read it, or null. */
export function readHash(path: string): string | null {
    try {
        return localStorage.getItem(storageKey(path));
    } catch {
        return null;
    }
}

/** Records the page at `path` as read at `hash`, or as unread when `hash` is null. */
export function setReadHash(path: string, hash: string | null) {
    try {
        if (hash) localStorage.setItem(storageKey(path), hash);
        else localStorage.removeItem(storageKey(path));
    } catch {
        // Storage can be full or disabled; the status then lasts for this visit only.
    }

    window.dispatchEvent(new Event(READING_EVENT));
}

function subscribe(onChange: () => void) {
    window.addEventListener(READING_EVENT, onChange);
    window.addEventListener("storage", onChange);

    return () => {
        window.removeEventListener(READING_EVENT, onChange);
        window.removeEventListener("storage", onChange);
    };
}

/**
 * The hash the page at `path` had when the reader read it, kept current as
 * pages are read in this tab or another. Null on the server and while the page
 * hydrates, since only the browser knows the reader's history.
 */
export function useReadHash(path: string): string | null {
    return useSyncExternalStore(
        subscribe,
        () => readHash(path),
        () => null,
    );
}
