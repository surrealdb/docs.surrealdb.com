import {
    ActionIcon,
    Anchor,
    Box,
    type BoxProps,
    Collapse,
    Group,
    NavLink,
    Stack,
    Text,
} from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { Eyebrow, Icon, iconChevronDown } from "@surrealdb/ui";
import { useEffect, useId, useRef, useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import {
    docsHref,
    type NavGroup,
    type NavLink as NavLinkItem,
    type NavSection,
} from "~/utils/navigation";
import { useReadHash } from "~/utils/reading";
import { isSectionHub } from "~/utils/section-hubs";
import { RailHeading, RailModel, RailOverview } from "./rail";
import classes from "./style.module.scss";

/**
 * Left inset of the rail's blocks. The rail pads its own edge, so the blocks
 * inside it need none of their own.
 */
export const SIDEBAR_INSET = 0;

export interface SidebarPaneProps extends BoxProps {
    children: React.ReactNode;
}

/**
 * A rail's middle, shared by the docs tree and the labs filters so both set
 * their blocks the same way, in the rail and in the menu drawer alike.
 */
export function SidebarPane({ children, ...props }: SidebarPaneProps) {
    return (
        <Stack
            gap="xl"
            {...props}
        >
            {children}
        </Stack>
    );
}

export interface SidebarSectionHeadingProps {
    children: React.ReactNode;
    /**
     * Sets the heading as a small uppercase eyebrow, the treatment of the nav
     * dropdowns' section labels, rather than a 16px title. The labs filter
     * rail uses it.
     */
    eyebrow?: boolean;
    /** Makes the heading a link, to the page the section opens with. */
    href?: string;
    /** Whether the reader is on the page `href` names. */
    active?: boolean;
    /** A control at the end of the row, such as the button that opens a group. */
    trailing?: React.ReactNode;
    /** Closes up the space around the row, for a list of group headings. */
    compact?: boolean;
    /** Sets the title smaller, for a heading inside a group. */
    small?: boolean;
}

/**
 * Heading row for a sidebar section, shared with the labs filter rail. Text
 * only: the section headings carry no icons.
 */
export function SidebarSectionHeading({
    children,
    eyebrow = false,
    href,
    active = false,
    trailing,
    compact = false,
    small = false,
}: SidebarSectionHeadingProps) {
    const label = href ? (
        <Anchor
            className={classes.sidebarHeadingLink}
            href={href}
            aria-current={active ? "page" : undefined}
            data-active={active || undefined}
            underline="never"
            inherit
        >
            {children}
        </Anchor>
    ) : (
        children
    );

    return (
        <Group
            align="center"
            gap="sm"
            mt={compact ? 0 : "md"}
            mb={compact ? 2 : "xs"}
            px={14}
            py={compact ? 7 : 0}
            wrap="nowrap"
        >
            {eyebrow ? (
                <Eyebrow
                    component="h3"
                    flex={1}
                    m={0}
                >
                    {label}
                </Eyebrow>
            ) : (
                <Text
                    component="h3"
                    fz="sm"
                    fw={small ? 400 : 500}
                    c="var(--surreal-text-primary)"
                    flex={1}
                >
                    {label}
                </Text>
            )}
            {trailing}
        </Group>
    );
}

/**
 * A dot on a link to a page that changed since the reader read it. Pages the
 * reader has not read get none, so the dots stay rare enough to notice.
 */
function UpdatedDot({ link }: { link: NavLinkItem }) {
    const readAt = useReadHash(link.path);

    if (!link.hash || !readAt || readAt === link.hash) return null;

    return (
        <Box
            component="span"
            role="img"
            aria-label="Updated since you read it"
            title="Updated since you read it"
            w={6}
            h={6}
            bg="orange"
            bdrs="50%"
        />
    );
}

function normalize(href: string) {
    return href.replace(/\/$/, "");
}

function hasActiveDescendant(urlPathname: string, links: NavLinkItem[]): boolean {
    const pathname = normalize(urlPathname);

    for (const link of links) {
        if (pathname === normalize(link.path)) return true;
        if (link.children?.length && hasActiveDescendant(urlPathname, link.children)) return true;
    }

    return false;
}

/**
 * A page that has pages under it. Its text links to the page, and a separate
 * button opens or closes the pages under it without leaving the current one.
 * It is open while the current page is inside it, and stays open once the
 * reader has opened it.
 */
function SidebarNavBranch({
    link,
    active,
    current,
    children,
}: {
    link: NavLinkItem;
    active: boolean;
    current: boolean;
    children: React.ReactNode;
}) {
    const [opened, setOpened] = useState(current);
    const bodyId = useId();
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        if (current) setOpened(true);
    }, [current]);

    return (
        <Box>
            <Group
                gap={0}
                wrap="nowrap"
                align="center"
            >
                <NavLink
                    className={classes.sidebarNavLink}
                    label={link.title}
                    href={docsHref(link.path)}
                    rightSection={<UpdatedDot link={link} />}
                    aria-current={active ? "page" : undefined}
                    active={active}
                    flex={1}
                />
                <ActionIcon
                    variant="transparent"
                    className={classes.sidebarToggle}
                    size="sm"
                    onClick={() => setOpened((value) => !value)}
                    aria-expanded={opened}
                    aria-controls={bodyId}
                    aria-label={`${opened ? "Close" : "Open"} ${link.title}`}
                >
                    <Icon
                        path={iconChevronDown}
                        size="sm"
                        className={classes.sidebarChevron}
                        data-open={opened || undefined}
                    />
                </ActionIcon>
            </Group>
            <Collapse
                expanded={opened}
                id={bodyId}
                transitionDuration={reducedMotion ? 0 : 250}
                transitionTimingFunction="cubic-bezier(0.16, 1, 0.3, 1)"
            >
                <Box pl={16}>{children}</Box>
            </Collapse>
        </Box>
    );
}

function SidebarNavLink({ link }: { link: NavLinkItem }) {
    const { urlPathname } = usePageContext();
    const active = normalize(urlPathname) === normalize(link.path);

    if (link.children?.length) {
        return (
            <SidebarNavBranch
                link={link}
                active={active}
                current={active || hasActiveDescendant(urlPathname, link.children)}
            >
                {link.children.map((child) => (
                    <SidebarNavLink
                        key={child.path}
                        link={child}
                    />
                ))}
            </SidebarNavBranch>
        );
    }

    return (
        <NavLink
            className={classes.sidebarNavLink}
            label={link.title}
            href={docsHref(link.path)}
            rightSection={<UpdatedDot link={link} />}
            aria-current={active ? "page" : undefined}
            active={active}
        />
    );
}

export function SidebarSection({ section }: { section: NavSection }) {
    const { urlPathname } = usePageContext();
    const { landing } = section;
    // Every heading opens its section. When the first page repeats the heading
    // it has no row of its own, so the heading carries that page's current
    // state; otherwise the row below already does.
    const target = landing ?? section.links[0];

    return (
        <Box component="section">
            <SidebarSectionHeading
                href={target ? docsHref(target.path) : undefined}
                active={landing ? normalize(urlPathname) === normalize(landing.path) : false}
                trailing={landing && <UpdatedDot link={landing} />}
            >
                {section.title}
            </SidebarSectionHeading>
            <Stack gap="xs">
                {section.links.map((link) => (
                    <SidebarNavLink
                        key={link.path}
                        link={link}
                    />
                ))}
            </Stack>
        </Box>
    );
}

/** The rows that a group shows when it is open: its pages and its parts. */
function groupRows(group: NavGroup): number {
    return group.links.length + group.sections.length;
}

function sectionContains(section: NavSection, urlPathname: string): boolean {
    return (
        (section.landing !== undefined &&
            normalize(urlPathname) === normalize(section.landing.path)) ||
        hasActiveDescendant(urlPathname, section.links)
    );
}

function groupContains(group: NavGroup, urlPathname: string): boolean {
    return (
        normalize(urlPathname) === normalize(group.path) ||
        (group.landing !== undefined && normalize(urlPathname) === normalize(group.landing.path)) ||
        hasActiveDescendant(urlPathname, group.links) ||
        group.sections.some((section) => sectionContains(section, urlPathname))
    );
}

/** The most rows that a group can have and still open by itself as the place to start. */
const START_OPEN_MAX_ROWS = 12;

interface SidebarDisclosureProps {
    title: string;
    /** The page the heading links to. */
    href: string;
    /** Whether the reader is on the page the heading is. */
    active: boolean;
    /** Whether the current page is inside, which opens it. */
    current: boolean;
    /** Opens it while no group holds the current page, as the place to start. */
    start?: boolean;
    /** Sets it as a part of a group, with a smaller heading and no rail. */
    small?: boolean;
    /** The page the heading is, when it has no row of its own, for its updated dot. */
    landing?: NavLinkItem;
    children: React.ReactNode;
}

/**
 * A heading that links to a page, with a button that opens or closes the pages
 * under it in place. It is open when the current page is inside it, and stays
 * open once the reader has opened it. The pages of a closed one are not
 * rendered, so a section with hundreds of pages sends the links of the open
 * parts only: they are mounted before it opens, and removed once it has closed.
 */
function SidebarDisclosure({
    title,
    href,
    active,
    current,
    start = false,
    small = false,
    landing,
    children,
}: SidebarDisclosureProps) {
    const [opened, setOpened] = useState(current || start);
    const [mounted, setMounted] = useState(current || start);
    const touched = useRef(false);
    const bodyId = useId();
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        if (current) {
            setMounted(true);
            setOpened(true);
        }
    }, [current]);

    // The place to start closes again once the reader is elsewhere, unless the
    // reader opened it.
    useEffect(() => {
        if (!start && !current && !touched.current) setOpened(false);
    }, [start, current]);

    function toggle() {
        touched.current = true;
        if (!opened) setMounted(true);
        setOpened((value) => !value);
    }

    return (
        <Box component="section">
            <SidebarSectionHeading
                compact
                small={small}
                href={href}
                active={active}
                trailing={
                    <>
                        {landing && <UpdatedDot link={landing} />}
                        <ActionIcon
                            variant="transparent"
                            className={classes.sidebarToggle}
                            size="sm"
                            onClick={toggle}
                            aria-expanded={opened}
                            aria-controls={bodyId}
                            aria-label={`${opened ? "Close" : "Open"} ${title}`}
                        >
                            <Icon
                                path={iconChevronDown}
                                size="sm"
                                className={classes.sidebarChevron}
                                data-open={opened || undefined}
                            />
                        </ActionIcon>
                    </>
                }
            >
                {title}
            </SidebarSectionHeading>
            <Collapse
                expanded={opened}
                id={bodyId}
                transitionDuration={reducedMotion ? 0 : 250}
                transitionTimingFunction="cubic-bezier(0.16, 1, 0.3, 1)"
                onTransitionEnd={() => {
                    if (!opened) setMounted(false);
                }}
            >
                {mounted && (
                    <Stack
                        gap="xs"
                        className={small ? classes.sidebarSubgroupBody : classes.sidebarGroupBody}
                    >
                        {children}
                    </Stack>
                )}
            </Collapse>
        </Box>
    );
}

/** A page that stands as a heading, at the level of the groups, with nothing to open. */
function SidebarLeaf({
    title,
    path,
    small = false,
    landing,
}: {
    title: string;
    path: string;
    small?: boolean;
    /** The page the row is, for its updated dot. */
    landing?: NavLinkItem;
}) {
    const { urlPathname } = usePageContext();

    return (
        <SidebarSectionHeading
            compact
            small={small}
            href={docsHref(path)}
            active={normalize(urlPathname) === normalize(path)}
            trailing={landing && <UpdatedDot link={landing} />}
        >
            {title}
        </SidebarSectionHeading>
    );
}

/**
 * One collection of a section: a heading and its pages, and under them the
 * parts that the collection groups its pages into, each one closed until it
 * holds the current page.
 */
function SidebarGroup({ group, start = false }: { group: NavGroup; start?: boolean }) {
    const { urlPathname } = usePageContext();
    // With no part holding the current page, the first part is the place to start,
    // except on a section hub.
    const startPart =
        isSectionHub(urlPathname) ||
        group.sections.some((section) => sectionContains(section, urlPathname))
            ? -1
            : 0;

    if (group.links.length === 0 && group.sections.length === 0) {
        return (
            <SidebarLeaf
                title={group.title}
                path={group.landing?.path ?? group.path}
                landing={group.landing}
            />
        );
    }

    return (
        <SidebarDisclosure
            title={group.title}
            href={docsHref(group.path)}
            active={
                group.landing ? normalize(urlPathname) === normalize(group.landing.path) : false
            }
            current={groupContains(group, urlPathname)}
            start={start}
            landing={group.landing}
        >
            {group.links.map((link) => (
                <SidebarNavLink
                    key={link.path}
                    link={link}
                />
            ))}
            {group.sections.map((section, index) => {
                const target = section.landing ?? section.links[0];

                // A part with only a landing page has nothing to open, so it is a row.
                // A part of one other page still opens, so it keeps its place when more
                // pages join it and its row is not named after a page it does not match.
                if (section.links.length === 0 && section.landing) {
                    return (
                        <SidebarLeaf
                            key={section.title}
                            small
                            title={section.title}
                            path={section.landing.path}
                            landing={section.landing}
                        />
                    );
                }

                return (
                    <SidebarDisclosure
                        key={section.title}
                        small
                        title={section.title}
                        href={target ? docsHref(target.path) : docsHref(group.path)}
                        active={
                            section.landing
                                ? normalize(urlPathname) === normalize(section.landing.path)
                                : false
                        }
                        current={sectionContains(section, urlPathname)}
                        start={index === startPart && section.links.length <= START_OPEN_MAX_ROWS}
                        landing={section.landing}
                    >
                        {section.links.map((link) => (
                            <SidebarNavLink
                                key={link.path}
                                link={link}
                            />
                        ))}
                    </SidebarDisclosure>
                );
            })}
        </SidebarDisclosure>
    );
}

/**
 * Brings the current page into view in the scrolling listing, so a reader who
 * arrives from a link sees where they are among the pages around it. The page
 * itself does not move.
 */
function useRevealCurrentPage(urlPathname: string) {
    const nav = useRef<HTMLDivElement>(null);

    // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each page
    useEffect(() => {
        const current = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
        const scroller = nav.current?.closest<HTMLElement>("[data-sidebar-scroll]");

        if (!current || !scroller) return;

        const view = scroller.getBoundingClientRect();
        const item = current.getBoundingClientRect();

        if (item.top >= view.top && item.bottom <= view.bottom) return;

        scroller.scrollTop += item.top - view.top - view.height / 2 + item.height / 2;
    }, [urlPathname]);

    return nav;
}

export interface SidebarProps extends BoxProps {
    navigation: NavSection[];
    /** The whole section's sidebar, as groups. It is shown instead of `navigation` when given. */
    groups?: NavGroup[];
    versionSelector?: React.ReactNode;
}

/**
 * The rail's middle on a documentation page: the model switch, the sections of
 * the product's docs and the topics of the current section.
 */
export function Sidebar({ navigation, groups, versionSelector, ...props }: SidebarProps) {
    const { urlPathname } = usePageContext();
    const nav = useRevealCurrentPage(urlPathname);
    // With no group holding the current page, the first group is the place to
    // start. A section hub opens none: its cards are the place to start, and the
    // headings of an open group would read as the reader's selection.
    const startGroup =
        isSectionHub(urlPathname) || groups?.some((group) => groupContains(group, urlPathname))
            ? -1
            : 0;

    return (
        <SidebarPane {...props}>
            <RailModel />
            {versionSelector}
            <RailOverview />
            <Box
                component="nav"
                aria-label="Topics"
                ref={nav}
                className={classes.railTopics}
            >
                <RailHeading>Topics</RailHeading>
                <Stack gap={groups ? 2 : "lg"}>
                    {groups
                        ? groups.map((group, index) => (
                              <SidebarGroup
                                  key={group.path}
                                  group={group}
                                  start={
                                      index === startGroup &&
                                      groupRows(group) <= START_OPEN_MAX_ROWS
                                  }
                              />
                          ))
                        : navigation.map((section) => (
                              <SidebarSection
                                  key={section.title}
                                  section={section}
                              />
                          ))}
                </Stack>
            </Box>
        </SidebarPane>
    );
}
