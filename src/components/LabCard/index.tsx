import {
    Anchor,
    Avatar,
    Badge,
    Box,
    CheckboxIndicator,
    Group,
    Image,
    Paper,
    Text,
    Title,
    UnstyledButton,
} from "@mantine/core";
import { CodeBlock, Icon, iconArrowUpRight, iconSurreal, Spacer } from "@surrealdb/ui";
import { memo } from "react";
import placeholderAvatar from "~/assets/img/labs-authors/placeholder.png";
import { labAgeOpacity, snippetLanguage } from "~/utils/labs";
import classes from "./style.module.scss";

const AUTHOR_AVATARS = import.meta.glob<string>("../../assets/img/labs-authors/*.{jpg,png}", {
    eager: true,
    import: "default",
    query: "?url",
}) as Record<string, string>;

export interface LabCardItem {
    slug: string;
    title: string;
    /** `YYYY-MM-DD`; older labs fade, see `labAgeOpacity`. */
    date: string;
    description?: string;
    url?: string;
    format: string;
    author:
        | "surrealdb"
        | {
              name: string;
              role?: string;
              avatar?: string;
          };
    topics: string[];
    languages?: string[];
    snippet?: string;
    image?: string;
}

export interface LabCardProps {
    item: LabCardItem;
    /** When set, the card toggles selection instead of opening its link. Called with the item's slug. */
    onSelect?: (slug: string) => void;
    selected?: boolean;
}

function getAuthorAvatarUrl(slug: string): string | undefined {
    const base = `../../assets/img/labs-authors/${slug}`;
    return AUTHOR_AVATARS[`${base}.jpg`] ?? AUTHOR_AVATARS[`${base}.png`];
}

// Memoised: the labs grid re-renders on every filter change, and most cards' props are unchanged.
export const LabCard = memo(function LabCard({ item, onSelect, selected = false }: LabCardProps) {
    let authorName: string;
    let authorRole: string | undefined;
    let avatarSrc: string | undefined;

    if (item.author === "surrealdb") {
        authorName = "SurrealDB";
        authorRole = "Official";
    } else {
        authorName = item.author.name;
        authorRole = item.author.role;
        avatarSrc =
            (item.author.avatar && getAuthorAvatarUrl(item.author.avatar)) || placeholderAvatar;
    }

    const href = item.url || "#";
    const isExternal = href.startsWith("http");
    const description = item.description?.trim();

    const card = (
        <Paper
            className={classes.root}
            style={{ "--lab-age-opacity": labAgeOpacity(item.date) }}
            p="lg"
            data-selected={selected || undefined}
        >
            {item.image && (
                <Image
                    src={item.image}
                    alt=""
                    loading="lazy"
                    radius="sm"
                    mb="xs"
                    style={{ aspectRatio: "16 / 9" }}
                />
            )}

            <Group
                gap="sm"
                wrap="nowrap"
                align="flex-start"
            >
                {/* The tick box and the format label share one
                    centre line, whatever their heights; the topics beside
                    them can wrap, so the outer row stays top-aligned. */}
                <Group
                    gap="sm"
                    wrap="nowrap"
                    align="center"
                    miw={0}
                    mih={22}
                >
                    {onSelect && <CheckboxIndicator checked={selected} />}
                    {/* Same kicker treatment as the nav dropdowns' section
                        labels, so the format reads as an eyebrow rather
                        than competing with the title. */}
                    <Text
                        className={classes.category}
                        lineClamp={1}
                    >
                        {item.format}
                    </Text>
                </Group>
                <Spacer />
                {item.topics.length > 0 && (
                    // Topics wrap onto further lines rather than
                    // truncating, since an item can carry any number.
                    <Group
                        gap={4}
                        justify="flex-end"
                    >
                        {item.topics.map((topic) => (
                            <Badge
                                key={topic}
                                variant="filled"
                                // A solid tag in the product accent, not Mantine
                                // violet: Lilac on the Database docs, with white
                                // text as on every accent fill.
                                color="var(--surreal-accent)"
                                c="var(--surreal-accent-contrast)"
                                size="md"
                            >
                                {topic}
                            </Badge>
                        ))}
                    </Group>
                )}
            </Group>

            <Title
                mt="md"
                order={3}
                fz="lg"
                fw={500}
                c="bright"
                lineClamp={2}
                lh={1.35}
                className={classes.title}
            >
                {item.title}
            </Title>

            {description && (
                <Text
                    className={classes.description}
                    fz="sm"
                    lineClamp={2}
                    opacity={0.8}
                >
                    {description}
                </Text>
            )}

            {item.snippet && (
                // The whole card is a link or a button, so the copy button is hidden.
                <CodeBlock
                    mt="xs"
                    value={item.snippet}
                    lang={snippetLanguage(item.languages)}
                    copyCodeProps={{ display: "none" }}
                />
            )}

            <Spacer />

            <Group
                mt="md"
                gap="sm"
            >
                {item.author === "surrealdb" ? (
                    // Official entries carry the brand mark on the
                    // product accent rather than initials.
                    <Avatar
                        size="sm"
                        className={classes.officialAvatar}
                    >
                        <Icon
                            path={iconSurreal}
                            size={18}
                        />
                    </Avatar>
                ) : (
                    <Avatar
                        src={avatarSrc}
                        alt=""
                        size="sm"
                    />
                )}
                <Box>
                    <Text
                        fz="sm"
                        fw={500}
                        lh={1.3}
                        lineClamp={1}
                        c="bright"
                    >
                        {authorName}
                    </Text>
                    {authorRole && (
                        <Text
                            fz="xs"
                            lh={1.3}
                            lineClamp={1}
                            c="dimmed"
                        >
                            {authorRole}
                        </Text>
                    )}
                </Box>
                <Spacer />
                {isExternal && (
                    <Icon
                        path={iconArrowUpRight}
                        size="sm"
                        className={classes.open}
                        aria-hidden
                    />
                )}
            </Group>
        </Paper>
    );

    if (onSelect) {
        return (
            <UnstyledButton
                className={classes.anchor}
                onClick={() => onSelect(item.slug)}
                aria-pressed={selected}
                display="block"
                w="100%"
                h="100%"
            >
                {card}
            </UnstyledButton>
        );
    }

    return (
        <Anchor
            href={href}
            underline="never"
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className={classes.anchor}
            c="unset"
        >
            {card}
        </Anchor>
    );
});
