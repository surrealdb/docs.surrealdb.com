import { Anchor, Box, Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useEffect, useRef, useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { Footer } from "~/components/Footer";
import type { NavSection } from "~/utils/navigation";
import { MobileHeader, MobileNav } from "./header";
import { PageNavigationProvider } from "./mobile-menu";
import { getProductFromPath } from "./products";
import classes from "./style.module.scss";

/**
 * The page frame: the canvas, the top bar and menu drawer that stand in for
 * the rail below `lg`, and the footer.
 *
 * This sits in the root layout rather than in each page group's, so the bar and
 * the drawer outlive a move between groups. The rail itself belongs to each
 * group's layout, which renders it on the server with the page's own tree.
 */
export function PageFrame({ children }: { children: React.ReactNode }) {
    const [menuOpened, { toggle: toggleMenu, close: closeMenu }] = useDisclosure();
    const [pageNavigation, setPageNavigation] = useState<NavSection[] | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const { urlPathname } = usePageContext();

    const product = getProductFromPath(urlPathname);
    const accent = product === "agent-memory" ? "memory" : "database";

    // Mantine portals its drawers and menus to `document.body`, outside this
    // element, so the accent tokens have to be reachable from the root too.
    useEffect(() => {
        document.documentElement.dataset.product = product;
        document.documentElement.dataset.surrealAccent = accent;
    }, [product, accent]);

    // The drawer used to be discarded along with the layout on every
    // navigation, which closed it as a side effect. It now outlives the page,
    // so following one of its own links has to close it.
    // biome-ignore lint/correctness/useExhaustiveDependencies: re-run on route change
    useEffect(() => {
        closeMenu();
    }, [urlPathname]);

    // The menu opens on the page the reader is on, which can sit far down a
    // long sidebar, so it is scrolled into the middle of the menu.
    useEffect(() => {
        if (!menuOpened) return;
        const timer = window.setTimeout(() => {
            menuRef.current
                ?.querySelector('[data-mobile-page-nav] [aria-current="page"]')
                ?.scrollIntoView({ block: "center" });
        }, 50);
        return () => window.clearTimeout(timer);
    }, [menuOpened]);

    return (
        <Box
            className={classes.layout}
            data-product={product}
            data-surreal-accent={accent}
        >
            {/* First tab stop on every page: keyboard and screen-reader users
                jump past the header and the whole sidebar tree (WCAG 2.4.1). */}
            <Anchor
                href="#main-content"
                className={classes.skipLink}
            >
                Skip to content
            </Anchor>
            <MobileHeader
                opened={menuOpened}
                onToggle={toggleMenu}
            />
            <Drawer
                opened={menuOpened}
                onClose={closeMenu}
                size="325px"
                hiddenFrom="lg"
                title="Menu"
                closeButtonProps={{ "aria-label": "Close menu" }}
                classNames={{ header: classes.drawerHeader }}
            >
                <Box ref={menuRef}>
                    <MobileNav pageNavigation={pageNavigation} />
                </Box>
            </Drawer>
            <PageNavigationProvider value={setPageNavigation}>{children}</PageNavigationProvider>
            <Footer />
        </Box>
    );
}
