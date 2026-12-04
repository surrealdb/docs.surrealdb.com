import { Anchor, Box, Flex, Text } from "@mantine/core";
import { Icon, iconChevronLeft, iconChevronRight } from "@surrealdb/ui";
import { docsHref } from "~/utils/navigation";
import type { AdjacentPages } from "~/utils/page-sequence";
import classes from "./style.module.scss";

export interface PageNavigationProps {
    adjacent: AdjacentPages;
}

/** The small label above a link: `Next`, or `Next - Integrate` where the page is in another part. */
const caption = (direction: string, context?: string) =>
    context ? `${direction} - ${context}` : direction;

export function PageNavigation({ adjacent }: PageNavigationProps) {
    const { prev, next } = adjacent;

    if (!prev && !next) return null;

    return (
        <Box
            className={classes.pageNavigation}
            mt="2xl"
        >
            {prev ? (
                <Anchor
                    className={classes.pageNavigationLink}
                    href={docsHref(prev.path)}
                    underline="never"
                >
                    <Flex
                        align="center"
                        gap="md"
                    >
                        <Icon
                            path={iconChevronLeft}
                            size="sm"
                        />
                        <Box lh="xs">
                            <Text
                                fz="xs"
                                opacity={0.6}
                                inherit
                            >
                                {caption("Previous", prev.context)}
                            </Text>
                            <Text
                                fz="lg"
                                fw={500}
                                c="bright"
                                inherit
                            >
                                {prev.title}
                            </Text>
                        </Box>
                    </Flex>
                </Anchor>
            ) : (
                <Box />
            )}
            {next ? (
                <Anchor
                    className={classes.pageNavigationLink}
                    href={docsHref(next.path)}
                    underline="never"
                    ta="right"
                >
                    <Flex
                        align="center"
                        justify="flex-end"
                        gap="md"
                    >
                        <Box lh="xs">
                            <Text
                                fz="xs"
                                opacity={0.6}
                                inherit
                            >
                                {caption("Next", next.context)}
                            </Text>
                            <Text
                                fz="lg"
                                fw={500}
                                c="bright"
                                inherit
                            >
                                {next.title}
                            </Text>
                        </Box>
                        <Icon
                            path={iconChevronRight}
                            size="sm"
                        />
                    </Flex>
                </Anchor>
            ) : (
                <Box />
            )}
        </Box>
    );
}
