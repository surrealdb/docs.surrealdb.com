import { Badge, Button, Group } from "@mantine/core";
import { useEffect, useState } from "react";
import { readHash, setReadHash } from "~/utils/reading";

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

/** Where input does not scroll the page: form fields and the sidebar's own scroller. */
const NOT_PAGE = "input, textarea, select, [contenteditable], [data-sidebar-scroll]";

const LABELS: Record<Status, { label: string; color: string }> = {
    unread: { label: "Not read yet", color: "gray" },
    read: { label: "Read", color: "green" },
    updated: { label: "Updated since you read it", color: "orange" },
};

export interface ReadingStatusProps {
    /** The page's URL path without `/docs`, which keys its entry. */
    path: string;
    /** The page's current content hash. */
    hash: string;
}

export function ReadingStatus({ path, hash }: ReadingStatusProps) {
    const [status, setStatus] = useState<Status | null>(null);

    useEffect(() => {
        const saved = readHash(path);

        setStatus(!saved ? "unread" : saved === hash ? "read" : "updated");

        if (saved === hash) return;

        // Wheel, touch and key input rather than the `scroll` event, which an
        // `#anchor` link also fires when it opens the page part way down.
        let scrolled = document.documentElement.scrollHeight <= window.innerHeight;
        let seconds = 0;

        const onInput = (event: Event) => {
            // Typing in a field and scrolling the sidebar do not scroll the page.
            if (event.target instanceof Element && event.target.closest(NOT_PAGE)) return;
            if (!(event instanceof KeyboardEvent) || SCROLL_KEYS.has(event.key)) scrolled = true;
        };

        const timer = setInterval(() => {
            if (document.visibilityState === "visible") seconds++;

            if (seconds >= READ_AFTER_SECONDS && scrolled) {
                setReadHash(path, hash);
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
    }, [path, hash]);

    // Rendered in the browser only, since the server cannot know the reader's history.
    if (!status) return null;

    // Marking a page unread does not restart tracking, so it stays unread for this visit.
    const markUnread = () => {
        setReadHash(path, null);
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
