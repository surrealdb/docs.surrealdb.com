import { Anchor, Box, Flex, Text } from "@mantine/core";
import { Eyebrow, Icon, iconChevronLeft, iconChevronRight } from "@surrealdb/ui";
import { useMemo } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { docsHref, findLinkIndex, flattenNavigation, type NavSection } from "~/utils/navigation";
import classes from "./style.module.scss";

export interface PageNavigationProps {
    navigation: NavSection[];
}

export function PageNavigation({ navigation }: PageNavigationProps) {
    const { urlPathname } = usePageContext();

    const pages = useMemo(() => {
        return flattenNavigation(navigation);
    }, [navigation]);

    const currentIndex = findLinkIndex(pages, urlPathname);

    if (currentIndex === -1) return null;

    const prev = currentIndex > 0 ? pages[currentIndex - 1] : null;
    const next = currentIndex < pages.length - 1 ? pages[currentIndex + 1] : null;

    if (!prev && !next) return null;

    return (
        <Box className={classes.pageNavigation}>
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
                            <Eyebrow
                                component="span"
                                display="block"
                                mb={4}
                            >
                                Previous
                            </Eyebrow>
                            <Text
                                fz="lg"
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
                            <Eyebrow
                                component="span"
                                display="block"
                                mb={4}
                            >
                                Next
                            </Eyebrow>
                            <Text
                                fz="lg"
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
