import { ActionIcon, Anchor, Box, Burger, Collapse, Group, Stack } from "@mantine/core";
import { Icon, iconChevronDown, iconSearch } from "@surrealdb/ui";
import { useEffect, useId, useState } from "react";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";
import { openDocsSearch } from "~/components/SearchDocs";
import { VersionMenu } from "~/components/VersionMenu";
import { docsHref, type NavSection } from "~/utils/navigation";
import { counterpartPath } from "~/utils/product-counterparts";
import { HEADER_CONTROL_SIZE } from "../ColorSchemeToggle";
import { keepMenuOpenForNextNavigation, type MobilePageNavigation } from "./mobile-menu";
import { flattenMenuItems, isMenuGroup, type NavEntry, navLinksForProduct } from "./nav";
import { getProductFromPath, type ProductId } from "./products";
import {
    DRAWER_SIGNIN_CTA,
    RailAccount,
    RailBrand,
    RailHeading,
    RailModel,
    useActiveOverviewHref,
} from "./rail";
import { SidebarSection } from "./sidebar";
import classes from "./style.module.scss";

export type {
    NavEntry,
    NavItem,
    NavMenuBadge,
    NavMenuGroup,
    NavMenuItem,
    NavMenuSection,
} from "./nav";

export interface MobileHeaderProps {
    opened?: boolean;
    onToggle?: () => void;
}

/**
 * The bar that stands in for the rail below `lg`: the brand, a search button
 * and the button that opens the rail as a drawer. It pins to the top of the
 * viewport.
 */
export function MobileHeader({ opened, onToggle }: MobileHeaderProps) {
    return (
        <Box
            component="header"
            aria-label="Main navigation"
            className={classes.mobileHeader}
            hiddenFrom="lg"
        >
            <Group
                h="100%"
                justify="space-between"
                wrap="nowrap"
                gap="sm"
            >
                <RailBrand />
                <Group
                    gap={4}
                    wrap="nowrap"
                >
                    <ActionIcon
                        variant="subtle"
                        size={HEADER_CONTROL_SIZE}
                        aria-label="Search the docs"
                        onClick={openDocsSearch}
                    >
                        <Icon path={iconSearch} />
                    </ActionIcon>
                    <Burger
                        opened={opened}
                        onClick={onToggle}
                        size="sm"
                        color="var(--surreal-text-primary)"
                        aria-label="Toggle navigation"
                    />
                </Group>
            </Group>
        </Box>
    );
}

export interface MobileNavProps {
    /** What the page being read hands to the menu: its own sidebar and the Get started ones. */
    pageNavigation?: MobilePageNavigation | null;
}

interface DrawerLink {
    label: string;
    href: string;
}

/**
 * A section of the menu: a link to the section, and a button that opens or
 * closes the pages under it without leaving the current page. It is open
 * while the current page is inside it.
 */
function DrawerGroup({
    entry,
    pages,
    active,
}: {
    entry: NavEntry;
    pages: DrawerLink[];
    active: boolean;
}) {
    const [opened, setOpened] = useState(active);
    const bodyId = useId();

    useEffect(() => {
        if (active) setOpened(true);
    }, [active]);

    return (
        <Box>
            <Group
                gap={0}
                wrap="nowrap"
                align="center"
            >
                <Anchor
                    href={entry.href}
                    underline="never"
                    className={classes.railLink}
                    data-active={active || undefined}
                    aria-current={active ? "page" : undefined}
                    flex={1}
                >
                    {entry.label}
                </Anchor>
                {pages.length > 0 && (
                    <ActionIcon
                        variant="transparent"
                        className={classes.sidebarToggle}
                        size="sm"
                        onClick={() => setOpened((value) => !value)}
                        aria-expanded={opened}
                        aria-controls={bodyId}
                        aria-label={`${opened ? "Close" : "Open"} ${entry.label}`}
                    >
                        <Icon
                            path={iconChevronDown}
                            size="sm"
                            className={classes.sidebarChevron}
                            data-open={opened || undefined}
                        />
                    </ActionIcon>
                )}
            </Group>
            <Collapse
                expanded={opened}
                id={bodyId}
            >
                <Stack
                    gap={2}
                    className={classes.sidebarGroupBody}
                >
                    {pages.map((page) => (
                        <Anchor
                            key={page.href}
                            href={page.href}
                            underline="never"
                            className={classes.railLink}
                        >
                            {page.label}
                        </Anchor>
                    ))}
                </Stack>
            </Collapse>
        </Box>
    );
}

/** The pages of a section's menu, or of Get started, as one flat list. */
function pagesOf(entry: NavEntry, start: NavSection[] | null): DrawerLink[] {
    if (isMenuGroup(entry)) {
        return flattenMenuItems(entry).map((item) => ({ label: item.label, href: item.href }));
    }

    return (start ?? []).flatMap((section) =>
        [...(section.landing ? [section.landing] : []), ...section.links]
            .filter((link) => docsHref(link.path) !== entry.href)
            .map((link) => ({ label: link.title, href: docsHref(link.path) })),
    );
}

/** The rail as the menu drawer shows it below `lg`. */
export function MobileNav({ pageNavigation }: MobileNavProps) {
    const { urlPathname } = usePageContext();
    const current = getProductFromPath(urlPathname);
    // The switch changes what the menu shows without leaving the page, so the
    // other product's sections and pages can be browsed in place.
    const [viewed, setViewed] = useState<ProductId>(current);
    // Choosing a product moves to the same page there when one exists, so
    // closing the menu leaves the reader in the product they chose. Otherwise
    // the menu only shows that product's pages, and the reader stays put.
    function selectProduct(id: ProductId) {
        setViewed(id);
        if (id === current) return;

        const path = counterpartPath(urlPathname, id);
        if (!path) return;

        keepMenuOpenForNextNavigation();
        navigate(`/docs${path === "/" ? "" : path}`);
    }

    const navLinks = navLinksForProduct(viewed);
    const activeHref = useActiveOverviewHref(viewed === current ? navLinks : []);
    const pageSections =
        viewed === current && pageNavigation && pageNavigation.navigation.length > 0
            ? pageNavigation.navigation
            : null;
    const start = pageNavigation?.start?.[viewed] ?? null;

    return (
        <Stack
            gap="xl"
            pb="lg"
            // The accent follows the product being viewed.
            data-product={viewed}
            data-surreal-accent={viewed === "agent-memory" ? "memory" : "database"}
        >
            <RailAccount
                signInCta={DRAWER_SIGNIN_CTA}
                placement="nav_drawer"
            />
            <RailModel
                onSelect={selectProduct}
                selected={viewed}
            />
            <Box
                component="nav"
                aria-label="Sections"
            >
                <RailHeading action={viewed === "surrealdb" ? <VersionMenu /> : undefined}>
                    Overview
                </RailHeading>
                <Stack gap={2}>
                    {navLinks.map((entry) => (
                        <DrawerGroup
                            key={entry.label}
                            entry={entry}
                            pages={pagesOf(entry, start)}
                            active={entry.href === activeHref}
                        />
                    ))}
                </Stack>
            </Box>
            {pageSections && (
                <Box
                    component="nav"
                    aria-label="Topics"
                    data-mobile-page-nav
                    className={classes.railTopics}
                >
                    <RailHeading>Topics</RailHeading>
                    <Stack gap="lg">
                        {pageSections.map((section) => (
                            <SidebarSection
                                key={section.title}
                                section={section}
                            />
                        ))}
                    </Stack>
                </Box>
            )}
        </Stack>
    );
}
