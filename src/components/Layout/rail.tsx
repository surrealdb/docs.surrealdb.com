import {
    ActionIcon,
    Anchor,
    Box,
    type BoxProps,
    Button,
    Group,
    Loader,
    Stack,
} from "@mantine/core";
import { Eyebrow } from "@surrealdb/ui";
import { ClientOnly } from "vike-react/ClientOnly";
import { usePageContext } from "vike-react/usePageContext";
import { ColorSchemeToggle, HEADER_CONTROL_SIZE } from "~/components/ColorSchemeToggle";
import { SurrealDBLogo } from "~/components/Logo";
import { SearchDocs } from "~/components/SearchDocs";
import { VersionMenu } from "~/components/VersionMenu";
import { type NavEntry, navLinksForPath } from "./nav";
import { ProductSwitcherSegmented, ProductWordmark } from "./product-switcher";
import { getProductFromPath } from "./products";
import classes from "./style.module.scss";

/**
 * Studio's sign-in, with the `cta` parameter naming the button that sent the
 * reader. The Google tag's cross-domain linker adds its own `_gl` parameter to
 * this link at click time, so the link itself carries no session values.
 *
 * The `cta` parameter is what tells Studio the visit came from the docs. Links
 * to Studio leave out `noreferrer` all the same, so Studio still receives the
 * referrer the browser allows, which under the default
 * `strict-origin-when-cross-origin` policy is the origin `https://surrealdb.com/`.
 */
export function signInUrl(cta: string) {
    return `https://studio.surrealdb.com/?signin=true&cta=${cta}`;
}

/**
 * The sign-in buttons' `cta` ids, each written once so the link's `cta`
 * parameter and the button's `data-cta` always match. They follow the
 * website's `nav_signin` and `nav_drawer_signin`.
 */
export const RAIL_SIGNIN_CTA = "docs_nav_signin";
export const DRAWER_SIGNIN_CTA = "docs_nav_drawer_signin";

function normalizeHref(href: string) {
    return href.replace(/^\/docs/, "").replace(/\/$/, "") || "/";
}

/** A section's hub page. A menu group without one has no row in the rail. */
function entryHref(entry: NavEntry): string | undefined {
    return entry.href;
}

/**
 * Resolves the one overview entry that owns the current page.
 *
 * Each entry's address is matched against the current path and the most
 * specific (longest) match wins. The root entry (`/docs`, normalising to `/`)
 * is "Get started": its pages are unprefixed (`/docs/what-is-surrealdb`), so
 * prefix matching cannot claim them, and it owns any page no other entry does.
 */
export function useActiveOverviewHref(navLinks: NavEntry[]): string | null {
    const { urlPathname } = usePageContext();
    const pathname = normalizeHref(urlPathname);

    let activeHref: string | null = null;
    let activeLength = -1;
    let rootHref: string | null = null;

    for (const entry of navLinks) {
        const href = entryHref(entry);
        if (!href) continue;

        const normalized = normalizeHref(href);
        if (normalized === "/") rootHref = href;

        const matches =
            normalized === "/"
                ? pathname === "/"
                : pathname === normalized || pathname.startsWith(`${normalized}/`);

        if (matches && normalized.length > activeLength) {
            activeHref = href;
            activeLength = normalized.length;
        }
    }

    return activeHref ?? rootHref;
}

/** A small uppercase heading over a group of the rail, such as "Model" or "Topics". */
export function RailHeading({ children }: { children: React.ReactNode }) {
    return (
        <Eyebrow
            component="h2"
            className={classes.railHeading}
        >
            {children}
        </Eyebrow>
    );
}

/**
 * The product switch, headed "Model", and for the Database docs the version
 * the pages show.
 */
export function RailModel() {
    const { urlPathname } = usePageContext();
    const product = getProductFromPath(urlPathname);

    return (
        <Box component="section">
            <RailHeading>Model</RailHeading>
            <ProductSwitcherSegmented current={product} />
            {product === "surrealdb" && (
                <Box mt="sm">
                    <VersionMenu />
                </Box>
            )}
        </Box>
    );
}

/** The sections of the current product's docs, headed "Overview". */
export function RailOverview() {
    const { urlPathname } = usePageContext();
    const navLinks = navLinksForPath(urlPathname);
    const activeHref = useActiveOverviewHref(navLinks);

    return (
        <Box
            component="nav"
            aria-label="Sections"
        >
            <RailHeading>Overview</RailHeading>
            <Stack gap={2}>
                {navLinks.map((entry) => {
                    const href = entryHref(entry);
                    if (!href) return null;

                    const active = href === activeHref;

                    return (
                        <Anchor
                            key={entry.label}
                            href={href}
                            underline="never"
                            className={classes.railLink}
                            data-active={active || undefined}
                            aria-current={active ? "page" : undefined}
                        >
                            {entry.label}
                        </Anchor>
                    );
                })}
            </Stack>
        </Box>
    );
}

export interface RailFootProps {
    /** The `cta` id of the sign-in button, which differs between the rail and the drawer. */
    signInCta: string;
    /** Where the sign-in button sits, for the `data-cta-placement` attribute. */
    placement: "nav" | "nav_drawer";
    /** Leaves out the search box, for the drawer, whose top bar has its own. */
    withSearch?: boolean;
}

/** Search, the colour scheme and sign-in, pinned to the foot of the rail. */
export function RailFoot({ signInCta, placement, withSearch = true }: RailFootProps) {
    return (
        <Stack
            gap="sm"
            className={classes.railFoot}
        >
            {withSearch && <SearchDocs mb={0} />}
            <Group
                gap="sm"
                wrap="nowrap"
            >
                <ClientOnly
                    fallback={
                        <ActionIcon
                            aria-label="Switch colour scheme"
                            size={HEADER_CONTROL_SIZE}
                        >
                            <Loader size="xs" />
                        </ActionIcon>
                    }
                >
                    <ColorSchemeToggle />
                </ClientOnly>
                <Button
                    component="a"
                    href={signInUrl(signInCta)}
                    target="_blank"
                    rel="noopener"
                    variant="filled"
                    h={HEADER_CONTROL_SIZE}
                    flex={1}
                    data-cta={signInCta}
                    data-cta-destination="studio"
                    data-cta-placement={placement}
                >
                    Sign in
                </Button>
            </Group>
        </Stack>
    );
}

export interface RailBrandProps {
    /** A control at the end of the row, such as the button that hides the rail. */
    action?: React.ReactNode;
}

/** The SurrealDB wordmark, a divider and the product's "Docs" wordmark. */
export function RailBrand({ action }: RailBrandProps) {
    const { urlPathname } = usePageContext();
    const product = getProductFromPath(urlPathname);

    return (
        <Group
            gap="sm"
            wrap="nowrap"
            className={classes.railBrand}
        >
            <Anchor
                href="/"
                aria-label="SurrealDB home"
                className={classes.railLogo}
            >
                <SurrealDBLogo height={24} />
            </Anchor>
            <Box
                className={classes.railBrandDivider}
                aria-hidden
            />
            <ProductWordmark current={product} />
            {action && <Box ml="auto">{action}</Box>}
        </Group>
    );
}

export interface DocsRailProps extends BoxProps {
    /** The rail's middle: the model switch, the sections and the topics. */
    children: React.ReactNode;
    /** A control at the end of the brand row. */
    brandAction?: React.ReactNode;
}

/**
 * The left column of every page from `lg` up, on the canvas beside the content
 * panel: the brand at the top, the page's navigation in the middle, which
 * scrolls on its own, and search, the colour scheme and sign-in at the foot.
 */
export function DocsRail({ children, brandAction, ...props }: DocsRailProps) {
    return (
        <Box
            className={classes.rail}
            {...props}
        >
            <RailBrand action={brandAction} />
            <Box
                className={classes.railScroll}
                data-sidebar-scroll
            >
                {children}
            </Box>
            <RailFoot
                signInCta={RAIL_SIGNIN_CTA}
                placement="nav"
            />
        </Box>
    );
}
