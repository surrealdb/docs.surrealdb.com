/**
 * The history of what SurrealQL reports about a system, kept in
 * `public/system-info/data.json` for the chart on the version history page and
 * the generated reference page. Each item is one key of one report, with the
 * releases that returned it as ranges of indexes into `tags`.
 */
import { join } from "node:path";

import type { Probe } from "./probe";

export const ROOT = join(import.meta.dir, "../..");
export const DATA_FILE = join(ROOT, "public/system-info/data.json");
const CLI_HISTORY = join(ROOT, "public/cli-history/data.json");

export interface Tag {
    name: string;
    date: string;
}

export interface Item {
    group: string;
    path: string;
    kind: string;
    ranges: [number, number][];
}

export interface History {
    note: string;
    tags: Tag[];
    items: Item[];
}

const NOTE =
    "Written by scripts/system-info/generate.ts. Each item is a key that a SurrealQL statement returned from a surreal binary of a release, and ranges are indexes into tags.";

const version = (name: string) => name.split(".").map(Number);

/** Stable releases from 2.0.0 on, in version order, with the date of each. */
export async function releaseTags(): Promise<Tag[]> {
    const data = (await Bun.file(CLI_HISTORY).json()) as {
        tags: { name: string; date: string; pre: boolean }[];
    };

    return data.tags
        .filter((tag) => !tag.pre && (version(tag.name.slice(1))[0] ?? 0) >= 2)
        .map((tag) => ({ name: tag.name.slice(1), date: tag.date }))
        .sort((a, b) => {
            const [x, y] = [version(a.name), version(b.name)];

            return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!;
        });
}

export async function readHistory(): Promise<History | undefined> {
    const file = Bun.file(DATA_FILE);

    return (await file.exists()) ? ((await file.json()) as History) : undefined;
}

const keyOf = (group: string, path: string) => `${group}\u0000${path}`;

function expand(ranges: [number, number][]): Set<number> {
    const set = new Set<number>();

    for (const [a, b] of ranges) for (let i = a; i <= b; i++) set.add(i);

    return set;
}

function compress(set: Set<number>): [number, number][] {
    const sorted = [...set].sort((a, b) => a - b);
    const out: [number, number][] = [];

    for (const i of sorted) {
        const last = out[out.length - 1];

        if (last && last[1] === i - 1) last[1] = i;
        else out.push([i, i]);
    }

    return out;
}

/** Sets which items each probed release returned, keeping what other releases returned. */
export function merge(
    history: History | undefined,
    tags: Tag[],
    probes: Map<number, Probe>,
): History {
    const items = new Map<string, { item: Item; set: Set<number> }>();

    // A release that sorts before the newest ones, such as a patch of an older
    // line, shifts the indexes after it, so the stored ranges follow the names
    const position = new Map(tags.map((tag, index) => [tag.name, index]));
    const moved = (old: number) => {
        const name = history?.tags[old]?.name;

        return name === undefined ? undefined : position.get(name);
    };

    for (const item of history?.items ?? []) {
        const set = new Set<number>();

        for (const old of expand(item.ranges)) {
            const index = moved(old);

            if (index !== undefined) set.add(index);
        }

        items.set(keyOf(item.group, item.path), { item, set });
    }

    for (const [index, probe] of probes) {
        for (const entry of items.values()) entry.set.delete(index);

        for (const [group, paths] of Object.entries(probe)) {
            for (const [path, kind] of Object.entries(paths)) {
                const key = keyOf(group, path);
                let entry = items.get(key);

                if (!entry) {
                    entry = { item: { group, path, kind, ranges: [] }, set: new Set() };
                    items.set(key, entry);
                }

                entry.set.add(index);

                // The newest release that returns the key decides its kind
                if (!entry.set.has(index + 1)) entry.item.kind = kind;
            }
        }
    }

    const merged = [...items.values()]
        .filter((entry) => entry.set.size > 0)
        .map((entry) => ({ ...entry.item, ranges: compress(entry.set) }))
        .sort((a, b) => a.group.localeCompare(b.group) || a.path.localeCompare(b.path));

    return { note: NOTE, tags, items: merged };
}

export const presentAt = (item: Item, index: number) =>
    item.ranges.some(([a, b]) => a <= index && index <= b);
