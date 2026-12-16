import { Badge, Button, Group } from "@mantine/core";
import { useEffect, useState } from "react";

/**
 * Where a reader stands with a page, kept in their own browser only. A visit
 * is recorded automatically; "read" is recorded only when they mark it.
 */
type Status = "new" | "visited" | "read" | "updated" | "read-updated";

/** What is stored for each page: the page's hash at the time, and whether it was marked read. */
interface Entry {
    h: string;
    read: boolean;
}

const STORAGE_PREFIX = "docs-reading:";

const LABELS: Record<Status, { label: string; color: string }> = {
    new: { label: "Not visited before", color: "gray" },
    visited: { label: "Visited", color: "gray" },
    read: { label: "Read", color: "green" },
    updated: { label: "Updated since your last visit", color: "orange" },
    "read-updated": { label: "Updated since you read it", color: "orange" },
};

function load(key: string): Entry | null {
    try {
        return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
        return null;
    }
}

function save(key: string, entry: Entry) {
    try {
        localStorage.setItem(key, JSON.stringify(entry));
    } catch {
        // Storage can be full or disabled; the status then lasts for this visit only.
    }
}

export interface ReadingStatusProps {
    /** The page's source file, relative to `src/content`, which keys its entry. */
    path: string;
    /** The page's current content hash. */
    hash: string;
}

export function ReadingStatus({ path, hash }: ReadingStatusProps) {
    const key = STORAGE_PREFIX + path;
    const [status, setStatus] = useState<Status | null>(null);

    // The status shows the page as the reader found it on arrival. A visit then
    // records the current hash, except on a page marked read, which keeps the
    // hash it was read at until the reader marks it read again.
    useEffect(() => {
        const saved = load(key);

        if (!saved) setStatus("new");
        else if (saved.h === hash) setStatus(saved.read ? "read" : "visited");
        else setStatus(saved.read ? "read-updated" : "updated");

        if (!saved?.read) save(key, { h: hash, read: false });
    }, [key, hash]);

    // Rendered in the browser only, since the server cannot know the reader's history.
    if (!status) return null;

    const read = status === "read";

    const toggle = () => {
        save(key, { h: hash, read: !read });
        setStatus(read ? "visited" : "read");
    };

    return (
        <Group
            gap="sm"
            mt="sm"
        >
            <Badge
                variant="light"
                color={LABELS[status].color}
            >
                {LABELS[status].label}
            </Badge>
            <Button
                size="compact-xs"
                variant="subtle"
                onClick={toggle}
            >
                {read ? "Mark as unread" : "Mark as read"}
            </Button>
        </Group>
    );
}
