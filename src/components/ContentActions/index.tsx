import { Box, Button, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Icon, iconBug, iconEdit, useStable } from "@surrealdb/ui";
import { useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { GITHUB_BASE, GITHUB_ISSUES } from "~/components/PageAside";
import { FeedbackModal, type Sentiment } from "~/modals/FeedbackModal";

/** A date as the docs show it to a reader, such as "3 November 2026". */
function formatDate(date: string): string {
    // Fixed to UTC so the server and the browser render the same day.
    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    }).format(new Date(date));
}

export interface PageContentActionsProps {
    /** The page's source file, relative to `src/content`. */
    contentPath: string;
    /** When the page's source last changed, as an ISO 8601 date, if known. */
    lastModified?: string;
}

export function PageContentActions({ contentPath, lastModified }: PageContentActionsProps) {
    const { urlPathname } = usePageContext();
    const editUrl = `${GITHUB_BASE}${contentPath}`;

    const [opened, { open, close }] = useDisclosure(false);
    const [sentiment, setSentiment] = useState<Sentiment>("helpful");

    const handleSentiment = useStable((sentiment: Sentiment) => {
        setSentiment(sentiment);
        open();
    });

    return (
        <>
            <Stack gap="lg">
                <Group
                    gap="md"
                    justify="space-between"
                    align="center"
                >
                    <Group
                        gap="sm"
                        align="center"
                    >
                        <Text
                            fz="lg"
                            mr="xs"
                        >
                            Was this page helpful?
                        </Text>
                        <Button
                            variant="light"
                            onClick={() => handleSentiment("helpful")}
                            miw={72}
                        >
                            Yes
                        </Button>
                        <Button
                            variant="light"
                            onClick={() => handleSentiment("not-helpful")}
                            miw={72}
                        >
                            No
                        </Button>
                    </Group>
                    <Group gap="sm">
                        <Button
                            component="a"
                            href={editUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="light"
                            leftSection={<Icon path={iconEdit} />}
                        >
                            Edit page
                        </Button>
                        <Button
                            component="a"
                            href={GITHUB_ISSUES}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="light"
                            leftSection={<Icon path={iconBug} />}
                        >
                            Report an issue
                        </Button>
                    </Group>
                </Group>
                {lastModified && (
                    <Text
                        fz="sm"
                        c="dimmed"
                        ta="right"
                    >
                        Last updated{" "}
                        <Box
                            component="time"
                            dateTime={lastModified}
                        >
                            {formatDate(lastModified)}
                        </Box>
                    </Text>
                )}
            </Stack>
            <FeedbackModal
                opened={opened}
                sentiment={sentiment}
                onClose={close}
                path={`/docs${urlPathname}`}
            />
        </>
    );
}
