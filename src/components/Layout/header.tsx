import { ActionIcon, Box, Burger, Group, Stack } from "@mantine/core";
import { Icon, iconSearch } from "@surrealdb/ui";
import { useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { openDocsSearch } from "~/components/SearchDocs";
import { HEADER_CONTROL_SIZE } from "../ColorSchemeToggle";
import type { MobilePageNavigation } from "./mobile-menu";
import { getProductFromPath, type ProductId } from "./products";
import {
    DRAWER_SIGNIN_CTA,
    RailBrand,
    RailFoot,
    RailHeading,
    RailModel,
    RailOverview,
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

/** The rail as the menu drawer shows it below `lg`. */
export function MobileNav({ pageNavigation }: MobileNavProps) {
    const { urlPathname } = usePageContext();
    const current = getProductFromPath(urlPathname);
    // The switch changes what the menu shows without leaving the page, so the
    // other product's sections and pages can be browsed in place.
    const [viewed, setViewed] = useState<ProductId>(current);
    const pageSections =
        viewed === current && pageNavigation && pageNavigation.navigation.length > 0
            ? pageNavigation.navigation
            : null;
    // Get started has no row in Overview: its pages are listed below, unless
    // the page being read is one of them and its own sidebar lists them.
    const startSections = pageSections?.some((section) => section.title === "Get started")
        ? null
        : (pageNavigation?.start?.[viewed] ?? null);

    return (
        <Stack
            gap="xl"
            pb="lg"
            // The accent follows the product being viewed.
            data-product={viewed}
        >
            <RailModel
                onSelect={setViewed}
                selected={viewed}
            />
            <RailOverview
                product={viewed}
                withoutStart
            />
            {startSections && startSections.length > 0 && (
                <Box
                    component="nav"
                    aria-label="Get started"
                >
                    <RailHeading>Get started</RailHeading>
                    <Stack gap="lg">
                        {startSections.map((section) => (
                            <SidebarSection
                                key={section.title}
                                section={section}
                            />
                        ))}
                    </Stack>
                </Box>
            )}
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
            <RailFoot
                signInCta={DRAWER_SIGNIN_CTA}
                placement="nav_drawer"
                withSearch={false}
            />
        </Stack>
    );
}
