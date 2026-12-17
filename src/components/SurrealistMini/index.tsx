import { Box, Text, useComputedColorScheme } from "@mantine/core";
import { SurrealistMini as KitSurrealistMini, type MiniConfig } from "@surrealdb/ui";
import { useEffect, useRef, useState } from "react";
import classes from "./style.module.scss";

type SurrealistMiniProps = Omit<MiniConfig, "transparent">;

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
 */
export function SurrealistMini({ theme, ...props }: SurrealistMiniProps) {
    const siteScheme = useComputedColorScheme("dark");
    const scheme = theme && theme !== "auto" ? theme : siteScheme;
    const root = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(false);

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
            data-orientation={props.orientation ?? "vertical"}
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
                className={classes.frame}
                config={{
                    ...props,
                    theme: scheme,
                    transparent: true,
                }}
            />
            {!active && (
                <Box
                    className={classes.touchCover}
                    onClick={() => setActive(true)}
                >
                    <Text
                        className={classes.touchCoverHint}
                        fz="xs"
                    >
                        Tap to use the editor
                    </Text>
                </Box>
            )}
        </Box>
    );
}
