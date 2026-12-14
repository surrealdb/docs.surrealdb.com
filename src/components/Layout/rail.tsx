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
import { type NavEntry, navLinksForPath, navLinksForProduct } from "./nav";
import { ProductSwitcherSegmented, ProductWordmark } from "./product-switcher";
import { getProductFromPath, type ProductId } from "./products";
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

export interface RailHeadingProps {
    children: React.ReactNode;
    /** A small control at the far end of the heading's row. */
    action?: React.ReactNode;
}

/** A small uppercase heading over a group of the rail, such as "Overview" or "Topics". */
export function RailHeading({ children, action }: RailHeadingProps) {
    const heading = (
        <Eyebrow
            component="h2"
            className={action ? undefined : classes.railHeading}
            m={action ? 0 : undefined}
        >
            {children}
        </Eyebrow>
    );

    if (!action) return heading;

    return (
        <Box className={classes.railHeadingRow}>
            {heading}
            {action}
        </Box>
    );
}

export interface RailModelProps {
    /** Chooses a product without leaving the page, for a menu that shows its links in place. */
    onSelect?: (id: ProductId) => void;
    /** The product the switch shows while `onSelect` is given. */
    selected?: ProductId;
}

/** The switch between the Database and Agent Memory docs. */
export function RailModel({ onSelect, selected }: RailModelProps) {
    const { urlPathname } = usePageContext();

    return (
        <ProductSwitcherSegmented
            current={getProductFromPath(urlPathname)}
            onSelect={onSelect}
            selected={selected}
        />
    );
}

/**
 * The sections of the current product's docs, headed "Overview". For the
 * Database docs the heading also holds the version the pages show.
 */
export interface RailOverviewProps {
    /** The product whose sections to list, where the menu shows one other than the page's. */
    product?: ProductId;
    /** Leaves out the Get started row, for a menu that lists those pages itself. */
    withoutStart?: boolean;
}

export function RailOverview({ product: shown, withoutStart }: RailOverviewProps) {
    const { urlPathname } = usePageContext();
    const product = shown ?? getProductFromPath(urlPathname);
    const navLinks = (shown ? navLinksForProduct(shown) : navLinksForPath(urlPathname)).filter(
        (entry) => !withoutStart || entry.label !== "Get started",
    );
    const activeHref = useActiveOverviewHref(navLinks);

    return (
        <Box
            component="nav"
            aria-label="Sections"
        >
            <RailHeading action={product === "surrealdb" ? <VersionMenu /> : undefined}>
                Overview
            </RailHeading>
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

/** The SurrealDB wordmark, a divider and the product's "Docs" wordmark. */
export function RailBrand() {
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
        </Group>
    );
}

export interface DocsRailProps extends BoxProps {
    /** The rail's middle: the model switch, the sections and the topics. */
    children: React.ReactNode;
}

/**
 * The left column of every page from `lg` up, on the canvas beside the content
 * panel: the brand at the top, the page's navigation in the middle, which
 * scrolls on its own, and search, the colour scheme and sign-in at the foot.
 */
export function DocsRail({ children, ...props }: DocsRailProps) {
    return (
        <Box
            className={classes.rail}
            {...props}
        >
            <RailBrand />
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
