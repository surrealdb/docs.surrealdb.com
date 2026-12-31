import { Anchor, Badge, Box, Group, Image, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { ExternalMark, isExternalHref } from "~/components/ExternalMark";
import { getImageUrl } from "~/utils/image-urls";
import classes from "./style.module.scss";

type StatusString =
    | "future"
    | "in development"
    | "coming soon"
    | "alpha"
    | "beta"
    | "complete"
    | "available"
    | `planned ${string}`;

interface IconBoxProps {
    title?: string;
    subtitle?: string;
    description?: string;
    status?: StatusString;
    href?: string;
    icon?: { light: string; dark: string } | string;
    /**
     * Draws the icon as a glyph in the product's colour, on a square tile of
     * its own, rather than as the image's own colours. For pictos, never for
     * brand logos.
     */
    tile?: boolean;
    children?: ReactNode;
}

const STATUS_COLORS: Record<string, string> = {
    complete: "green",
    available: "green",
    beta: "yellow",
    alpha: "orange",
    "coming soon": "orange",
    "in development": "orange",
    future: "gray",
};

function getStatusColor(status: string): string {
    return STATUS_COLORS[status] ?? (status.startsWith("planned") ? "blue" : "gray");
}

export function IconBox({
    title,
    subtitle,
    description,
    status,
    href,
    icon,
    tile = false,
    children,
}: IconBoxProps) {
    const onlyIcon = icon && !title && !description && !status;

    const lightSrc = typeof icon === "string" ? icon : icon?.light;
    const darkSrc = typeof icon === "string" ? icon : icon?.dark;

    const resolvedLightSrc = (lightSrc && getImageUrl(lightSrc)) || lightSrc;
    const resolvedDarkSrc = (darkSrc && getImageUrl(darkSrc)) || darkSrc;
    const unifiedSrc = resolvedLightSrc && !resolvedDarkSrc ? resolvedLightSrc : undefined;

    const content = (
        <>
            <Group
                justify="space-between"
                align="center"
                wrap="nowrap"
            >
                <Group
                    gap="sm"
                    align="center"
                    wrap="nowrap"
                >
                    {tile && resolvedLightSrc ? (
                        <Box
                            className={classes.tile}
                            aria-hidden
                        >
                            <Box
                                className={classes.tileGlyph}
                                style={{ maskImage: `url("${resolvedLightSrc}")` }}
                            />
                        </Box>
                    ) : unifiedSrc ? (
                        <Image
                            src={unifiedSrc}
                            alt={title ?? "Icon"}
                            w={20}
                            h={20}
                            fit="contain"
                            data-only-icon={onlyIcon || undefined}
                        />
                    ) : (
                        <>
                            {resolvedLightSrc && (
                                <Image
                                    src={resolvedLightSrc}
                                    alt={title ?? "Icon"}
                                    w={20}
                                    h={20}
                                    fit="contain"
                                    darkHidden
                                    data-only-icon={onlyIcon || undefined}
                                />
                            )}
                            {resolvedDarkSrc && (
                                <Image
                                    src={resolvedDarkSrc}
                                    alt={title ?? "Icon"}
                                    w={20}
                                    h={20}
                                    fit="contain"
                                    lightHidden
                                    data-only-icon={onlyIcon || undefined}
                                />
                            )}
                        </>
                    )}
                    {(title || subtitle) && (
                        <Stack gap={0}>
                            {title && (
                                <Text
                                    fz="lg"
                                    className={classes.title}
                                >
                                    {title}
                                    {isExternalHref(href) && <ExternalMark />}
                                </Text>
                            )}
                            {subtitle && <Text fz="sm">{subtitle}</Text>}
                        </Stack>
                    )}
                </Group>
                {status && (
                    <Badge
                        variant="light"
                        color={getStatusColor(status)}
                        size="sm"
                        className={classes.status}
                    >
                        {status}
                    </Badge>
                )}
            </Group>
            {description && (
                <Text
                    mt="sm"
                    fz="sm"
                    className={classes.description}
                    data-indented={(tile && Boolean(resolvedLightSrc)) || undefined}
                >
                    {description}
                </Text>
            )}
            {children}
        </>
    );

    const Component = href ? Anchor : Box;

    return (
        <Component
            {...(href ? { href, underline: "never" as const } : {})}
            className={classes.iconBox}
            data-only-icon={onlyIcon || undefined}
            data-has-href={!!href || undefined}
            data-tile={tile || undefined}
        >
            {content}
        </Component>
    );
}
