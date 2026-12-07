import { ActionIcon, Box, Burger, Group, Stack } from "@mantine/core";
import { Icon, iconSearch } from "@surrealdb/ui";
import { openDocsSearch } from "~/components/SearchDocs";
import type { NavSection } from "~/utils/navigation";
import { HEADER_CONTROL_SIZE } from "../ColorSchemeToggle";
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
    /** The sidebar of the page being read, shown below the sections when there is one. */
    pageNavigation?: NavSection[] | null;
}

/** The rail as the menu drawer shows it below `lg`. */
export function MobileNav({ pageNavigation }: MobileNavProps) {
    return (
        <Stack
            gap="xl"
            pb="lg"
        >
            <RailModel />
            <RailOverview />
            {pageNavigation && pageNavigation.length > 0 && (
                <Box
                    component="nav"
                    aria-label="Topics"
                    data-mobile-page-nav
                    className={classes.railTopics}
                >
                    <RailHeading>Topics</RailHeading>
                    <Stack gap="lg">
                        {pageNavigation.map((section) => (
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
