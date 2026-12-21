import { Anchor, Box, Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useEffect, useRef, useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { MobileHeader, MobileNav } from "./header";
import {
    consumeKeepMenuOpen,
    type MobilePageNavigation,
    PageNavigationProvider,
} from "./mobile-menu";
import { getProductFromPath } from "./products";
import classes from "./style.module.scss";

function trimSlash(path: string): string {
    return path.length > 1 ? path.replace(/\/$/, "") : path;
}

/** Whether an element is fully inside the area its scrolling container shows. */
function isInView(element: HTMLElement): boolean {
    let container = element.parentElement;
    while (container && container.scrollHeight <= container.clientHeight) {
        container = container.parentElement;
    }
    const box = element.getBoundingClientRect();
    const area = container?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
    return box.top >= area.top && box.bottom <= area.bottom;
}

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
    const [pageNavigation, setPageNavigation] = useState<MobilePageNavigation | null>(null);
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
        if (consumeKeepMenuOpen()) return;
        closeMenu();
    }, [urlPathname]);

    // The menu opens on the page the reader is on, which can sit far down a
    // long sidebar. The first link to that page is scrolled into the middle of
    // the menu, but only when it is out of view, so a page listed near the top,
    // such as the docs home, leaves the account and product controls in view.
    useEffect(() => {
        if (!menuOpened) return;
        const timer = window.setTimeout(() => {
            const menu = menuRef.current;
            if (!menu) return;
            const here = trimSlash(window.location.pathname);
            const link = [...menu.querySelectorAll<HTMLAnchorElement>("a[href]")].find(
                (a) => trimSlash(new URL(a.href).pathname) === here,
            );
            if (!link || isInView(link)) return;
            link.scrollIntoView({ block: "center" });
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
        </Box>
    );
}
