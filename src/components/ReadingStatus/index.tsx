import { Badge, Button, Group } from "@mantine/core";
import { useEffect, useState } from "react";

/**
 * Where a reader stands with a page, kept in their own browser only. A page
 * counts as read once the reader has spent `READ_AFTER_SECONDS` on it with the
 * tab visible and has scrolled it themselves, or the page fits in the window.
 */
type Status = "unread" | "read" | "updated";

/** Seconds a page must be visible before it counts as read. */
const READ_AFTER_SECONDS = 10;

/** Keys that scroll the page, which count as the reader scrolling. */
const SCROLL_KEYS = new Set(["ArrowDown", "PageDown", "End", " "]);

/** Each page's entry holds its content hash at the time the reader read it. */
const STORAGE_PREFIX = "docs-reading:";

const LABELS: Record<Status, { label: string; color: string }> = {
    unread: { label: "Not read yet", color: "gray" },
    read: { label: "Read", color: "green" },
    updated: { label: "Updated since you read it", color: "orange" },
};

function load(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function store(key: string, hash: string | null) {
    try {
        if (hash) localStorage.setItem(key, hash);
        else localStorage.removeItem(key);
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

    useEffect(() => {
        const saved = load(key);

        setStatus(!saved ? "unread" : saved === hash ? "read" : "updated");

        if (saved === hash) return;

        // Wheel, touch and key input rather than the `scroll` event, which an
        // `#anchor` link also fires when it opens the page part way down.
        let scrolled = document.documentElement.scrollHeight <= window.innerHeight;
        let seconds = 0;

        const onInput = (event: Event) => {
            if (!(event instanceof KeyboardEvent) || SCROLL_KEYS.has(event.key)) scrolled = true;
        };

        const timer = setInterval(() => {
            if (document.visibilityState === "visible") seconds++;

            if (seconds >= READ_AFTER_SECONDS && scrolled) {
                store(key, hash);
                setStatus("read");
                stop();
            }
        }, 1000);

        const stop = () => {
            clearInterval(timer);
            window.removeEventListener("wheel", onInput);
            window.removeEventListener("touchmove", onInput);
            window.removeEventListener("keydown", onInput);
        };

        window.addEventListener("wheel", onInput, { passive: true });
        window.addEventListener("touchmove", onInput, { passive: true });
        window.addEventListener("keydown", onInput);

        return stop;
    }, [key, hash]);

    // Rendered in the browser only, since the server cannot know the reader's history.
    if (!status) return null;

    // Marking a page unread does not restart tracking, so it stays unread for this visit.
    const markUnread = () => {
        store(key, null);
        setStatus("unread");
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
            {status === "read" && (
                <Button
                    size="compact-xs"
                    variant="subtle"
                    onClick={markUnread}
                >
                    Mark as unread
                </Button>
            )}
        </Group>
    );
}
