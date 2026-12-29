import { Anchor, Box, Button, Image, Text, Title } from "@mantine/core";
import { Icon, iconArrowRight, pictoMCP } from "@surrealdb/ui";
import type { ReactNode } from "react";
import { AgentBrand } from "~/components/AgentBrand";
import { getIconScope } from "~/lib/icon-scope";
import { AGENTS } from "~/utils/agents";
import { getImageUrl } from "~/utils/image-urls";
import type { ProductId } from "~/utils/product";
import { SDKS } from "~/utils/sdks";
import { HomeAgentCard } from "./agent-card";
import classes from "./style.module.scss";

/** Turns a row title into the id its heading is linked by. */
function slug(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

/** A text link with an arrow, under a grid of tiles. */
function MoreLink({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Anchor
            href={href}
            underline="never"
            className={classes.moreLink}
            mt="md"
        >
            {children}
            <Icon
                path={iconArrowRight}
                size="sm"
            />
        </Anchor>
    );
}

export interface HomeHeroProps {
    title: string;
    description: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel?: string;
    secondaryHref?: string;
}

/**
 * The top of the docs home: the page's heading, one line on what the docs
 * cover, the two ways in, and the agent setup prompt beside them.
 */
export function HomeHero({
    title,
    description,
    primaryLabel,
    primaryHref,
    secondaryLabel,
    secondaryHref,
}: HomeHeroProps) {
    return (
        <Box
            component="section"
            className={classes.hero}
        >
            <Box className={classes.heroGrid}>
                <Box miw={0}>
                    <Title
                        order={1}
                        className={classes.heroTitle}
                    >
                        {title}
                    </Title>
                    <Text className={classes.heroLede}>{description}</Text>
                    <Box className={classes.heroActions}>
                        <Button
                            component="a"
                            href={primaryHref}
                            variant="filled"
                            rightSection={
                                <Icon
                                    path={iconArrowRight}
                                    size="sm"
                                />
                            }
                        >
                            {primaryLabel}
                        </Button>
                        {secondaryLabel && secondaryHref && (
                            <Button
                                component="a"
                                href={secondaryHref}
                                variant="default"
                            >
                                {secondaryLabel}
                            </Button>
                        )}
                    </Box>
                </Box>
                <HomeAgentCard />
            </Box>
        </Box>
    );
}

/**
 * The agent setup card from the home page's hero, placed in the flow of a page
 * with the spacing of the blocks around it.
 */
export function AgentCard({ product }: { product?: ProductId }) {
    return (
        <Box my="lg">
            <HomeAgentCard product={product} />
        </Box>
    );
}

export interface HomeRowProps {
    title: string;
    description?: string;
    children?: ReactNode;
}

/**
 * One row of the docs home: what the row is for on the left, and the things to
 * choose from on the right. Below a comfortable width the two stack.
 */
export function HomeRow({ title, description, children }: HomeRowProps) {
    const id = slug(title);

    return (
        <Box
            component="section"
            className={classes.row}
            aria-labelledby={id}
        >
            <Box className={classes.rowInner}>
                <Box className={classes.rowSide}>
                    <Title
                        order={2}
                        id={id}
                        className={classes.rowTitle}
                    >
                        {title}
                    </Title>
                    {description && <Text className={classes.rowDescription}>{description}</Text>}
                </Box>
                <Box className={classes.rowBody}>{children}</Box>
            </Box>
        </Box>
    );
}

/** A two-column grid of tiles or section cards inside a row. */
export function HomeTiles({ children }: { children?: ReactNode }) {
    return <Box className={classes.tiles}>{children}</Box>;
}

export interface HomeTileProps {
    title: string;
    description?: string;
    href: string;
    icon?: string;
}

/** A tile that links to one way of starting, with its picto beside the words. */
export function HomeTile({ title, description, href, icon }: HomeTileProps) {
    const src = getImageUrl(icon);
    const external = href.startsWith("http");

    return (
        <Anchor
            href={href}
            underline="never"
            className={classes.tile}
            target={external ? "_blank" : undefined}
            rel={external ? "noopener" : undefined}
        >
            {src && (
                <Image
                    src={src}
                    alt=""
                    w={36}
                    h={36}
                    fit="contain"
                    className={classes.tileIcon}
                />
            )}
            <Box miw={0}>
                <Text
                    component="span"
                    className={classes.tileTitle}
                >
                    {title}
                </Text>
                {description && (
                    <Text
                        component="span"
                        className={classes.tileDescription}
                    >
                        {description}
                    </Text>
                )}
            </Box>
        </Anchor>
    );
}

export interface HomeSectionProps {
    title: string;
    description?: string;
    href: string;
    icon?: string;
    /** The section's key pages, as a markdown list of links. */
    children?: ReactNode;
}

/** A card for one part of the docs: its overview link, a line on it, and its key pages. */
export function HomeSection({ title, description, href, icon, children }: HomeSectionProps) {
    const src = getImageUrl(icon);

    return (
        <Box className={classes.section}>
            <Anchor
                href={href}
                underline="never"
                className={classes.sectionHead}
            >
                {src && (
                    <Image
                        src={src}
                        alt=""
                        w={32}
                        h={32}
                        fit="contain"
                    />
                )}
                <Title
                    order={3}
                    className={classes.sectionTitle}
                >
                    {title}
                </Title>
            </Anchor>
            {description && <Text className={classes.sectionDescription}>{description}</Text>}
            <Box className={classes.sectionLinks}>{children}</Box>
        </Box>
    );
}

/** A small tile with a mark and a name, for the language and agent grids. */
function LogoTile({ href, name, mark }: { href: string; name: string; mark: ReactNode }) {
    return (
        <Anchor
            href={href}
            underline="never"
            className={classes.logoTile}
        >
            <Box
                className={classes.logoMark}
                aria-hidden
            >
                {mark}
            </Box>
            <Text
                component="span"
                className={classes.logoName}
            >
                {name}
            </Text>
        </Anchor>
    );
}

/** Each official SDK as a small tile linking to its quickstart. */
export function SdkTiles() {
    const scope = getIconScope();

    return (
        <>
            <Box
                className={classes.logos}
                data-columns={5}
            >
                {SDKS.map((sdk) => (
                    <LogoTile
                        key={sdk.id}
                        href={sdk.href}
                        name={sdk.name}
                        mark={
                            <>
                                <Image
                                    src={scope[`Light${sdk.icon}`]}
                                    alt=""
                                    w={32}
                                    h={32}
                                    fit="contain"
                                    darkHidden
                                />
                                <Image
                                    src={scope[`Dark${sdk.icon}`]}
                                    alt=""
                                    w={32}
                                    h={32}
                                    fit="contain"
                                    lightHidden
                                />
                            </>
                        }
                    />
                ))}
            </Box>
            <MoreLink href="/docs/languages">All SDKs and community libraries</MoreLink>
        </>
    );
}

/** Each coding agent with a setup guide as a small tile, and any MCP client after them. */
export function AgentTiles() {
    return (
        <>
            <Box
                className={classes.logos}
                data-columns={4}
            >
                {AGENTS.map((agent) => (
                    <LogoTile
                        key={agent.id}
                        href={`/docs/agents/${agent.id}`}
                        name={agent.name}
                        mark={
                            <AgentBrand
                                agent={agent.id}
                                size={32}
                            />
                        }
                    />
                ))}
                <LogoTile
                    href="/docs/integrate/ai-agents/mcp/hosted"
                    name="Any MCP client"
                    mark={
                        <Image
                            src={pictoMCP}
                            alt=""
                            w={32}
                            h={32}
                            fit="contain"
                        />
                    }
                />
            </Box>
            <MoreLink href="/docs/agents">Agent setup guide</MoreLink>
        </>
    );
}
