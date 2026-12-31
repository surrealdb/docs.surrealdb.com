import { useSyncExternalStore } from "react";

/**
 * The storage prefix `@surrealdb/ui` uses for its own synced tabs, kept so a
 * choice a reader made before this store existed still applies.
 */
const STORAGE_PREFIX = "surreal-synced-tabs__";

/** The tab group key that every major version tab group and the header menu share. */
export const MAJOR_VERSION_KEY = "surrealdb-version";

/**
 * Keys whose choice follows the reader to every later page and visit, because it
 * says something about the reader: how they deploy, or what they write code in.
 * A group with any other key switches with the groups of that key on its own
 * page only. A page that compares the choices, such as one setting two languages
 * side by side, uses no key from this list.
 */
const REMEMBERED_KEYS: ReadonlySet<string> = new Set([
    "deployment",
    "language",
    "node-package-manager",
    "operating-system",
    "python-sync-async",
    "shell",
    "sql-dialect",
    MAJOR_VERSION_KEY,
]);

/** Where a selection is held: a key that is not remembered belongs to one page. */
function scoped(key: string): string {
    return REMEMBERED_KEYS.has(key) ? key : `${window.location.pathname}|${key}`;
}

type Listener = () => void;

const selected = new Map<string, string>();
const listeners = new Map<string, Set<Listener>>();

function read(key: string): string | null {
    const slot = scoped(key);
    if (selected.has(slot)) return selected.get(slot) ?? null;
    if (!REMEMBERED_KEYS.has(key)) return null;

    try {
        return localStorage.getItem(STORAGE_PREFIX + key);
    } catch {
        return null;
    }
}

function notify(key: string) {
    for (const listener of listeners.get(key) ?? []) listener();
}

/**
 * Fired on `window` with the key as its `detail` when a reader picks a tab, so
 * that a group showing a panel a link opened goes back to the reader's choice.
 */
export const SYNCED_TAB_SELECT_EVENT = "docs:synced-tab-select";

/**
 * Selects `label` in every tab group that shares `key` on this page. A remembered
 * key keeps it on every later page too, and passes it to other browser tabs
 * through the `storage` event.
 */
export function selectSyncedTab(key: string, label: string) {
    selected.set(scoped(key), label);
    window.dispatchEvent(new CustomEvent(SYNCED_TAB_SELECT_EVENT, { detail: key }));

    if (REMEMBERED_KEYS.has(key)) {
        try {
            localStorage.setItem(STORAGE_PREFIX + key, label);
        } catch {
            // Storage can be blocked; the choice still applies to this page.
        }
    }

    notify(key);
}

function subscribe(key: string, listener: Listener): () => void {
    let set = listeners.get(key);

    if (!set) {
        set = new Set();
        listeners.set(key, set);
    }

    set.add(listener);

    const onStorage = (event: StorageEvent) => {
        if (event.key !== STORAGE_PREFIX + key || event.newValue === null) return;
        selected.set(key, event.newValue);
        notify(key);
    };

    window.addEventListener("storage", onStorage);

    return () => {
        set.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
}

/**
 * The label selected for `key`, or `null` when there is none. The server and
 * the first client render both see `null`, so hydration matches, and the
 * stored choice applies straight after.
 */
export function useSyncedTab(key: string | undefined): string | null {
    return useSyncExternalStore(
        (listener) => (key ? subscribe(key, listener) : () => {}),
        () => (key ? read(key) : null),
        () => null,
    );
}
