import { Box, Button, Loader, Text, useComputedColorScheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { SurrealistMini as KitSurrealistMini, type MiniConfig } from "@surrealdb/ui";
import { useEffect, useRef, useState } from "react";
import classes from "./style.module.scss";

type SurrealistMiniProps = Omit<MiniConfig, "transparent">;

/** How long to wait for the embed to report it is ready before showing it anyway. */
const READY_FALLBACK_MS = 20_000;

/**
 * The kit's Surrealist embed, drawn on the card surface.
 *
 * The iframe paints its own background, which no stylesheet here can reach,
 * so the embed is asked to render transparently and the surface comes from the
 * box around it instead. Markdown attributes arrive as props and pass through
 * as the embed's config, as they do for the kit's own markdown mapping.
 *
 * The embed's `auto` theme follows the operating system rather than the site,
 * so it is handed the site's scheme unless a page sets a theme of its own.
 *
 * A frame keeps the gestures that start inside it, so on a touch screen a
 * reader who scrolls the page with a finger on the embed scrolls the embed
 * instead, and cannot leave it. Until the embed is tapped, a cover over it
 * (shown only on touch screens) leaves those gestures to the page. Touching
 * anything outside the embed covers it again.
 *
 * On a narrow screen the query and result panels are stacked, because side by
 * side each is too narrow to read. The embed reads its layout only when it
 * loads, so a change of layout loads it again.
 *
 * The embed takes a few seconds to start, longer on a slow connection, and
 * draws nothing until then. Being transparent, it would show two empty panels
 * in that time, which reads as broken. It posts a `ready` message to this page
 * once it has drawn, so until then a loader stands in for it. Should the
 * message never come, the embed is shown anyway after a while.
 */
export function SurrealistMini({ theme, orientation, ...props }: SurrealistMiniProps) {
    const siteScheme = useComputedColorScheme("dark");
    const narrow = useMediaQuery("(max-width: 48em)", false);
    const layout = narrow ? "vertical" : (orientation ?? "vertical");
    const scheme = theme && theme !== "auto" ? theme : siteScheme;
    const root = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const [active, setActive] = useState(false);
    const [ready, setReady] = useState(false);

    // A new layout loads the embed again, so it is not ready until it says so.
    // biome-ignore lint/correctness/useExhaustiveDependencies: reset on each new layout
    useEffect(() => {
        setReady(false);
        const fallback = setTimeout(() => setReady(true), READY_FALLBACK_MS);
        return () => clearTimeout(fallback);
    }, [layout]);

    useEffect(() => {
        const onMessage = (event: MessageEvent) => {
            if (event.source !== frame.current?.contentWindow) return;
            if (event.data?.action === "ready") setReady(true);
        };

        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    useEffect(() => {
        if (!active) return;

        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setActive(false);
        };

        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [active]);

    return (
        <Box
            ref={root}
            className={classes.root}
            data-orientation={layout}
            data-ready={ready || undefined}
        >
            {/* Square blocks behind the two panels, in the panels' own colour,
                so their rounded corners read as square. The panels are drawn
                inside the frame, where no stylesheet here reaches. */}
            <Box
                className={classes.panelBacking}
                data-panel="first"
                aria-hidden
            />
            <Box
                className={classes.panelBacking}
                data-panel="second"
                aria-hidden
            />
            <KitSurrealistMini
                key={layout}
                frameRef={frame}
                className={classes.frame}
                config={{
                    ...props,
                    orientation: layout,
                    theme: scheme,
                    transparent: true,
                }}
            />
            {!ready && (
                <Box
                    className={classes.loading}
                    role="status"
                >
                    <Loader size="sm" />
                    <Text
                        fz="sm"
                        c="var(--surreal-text-secondary)"
                    >
                        Loading the editor…
                    </Text>
                </Box>
            )}
            {ready && !active && (
                <Box
                    className={classes.touchCover}
                    onClick={() => setActive(true)}
                >
                    <Button
                        className={classes.touchCoverHint}
                        variant="filled"
                        size="sm"
                    >
                        Tap here to use the editor
                    </Button>
                </Box>
            )}
        </Box>
    );
}
