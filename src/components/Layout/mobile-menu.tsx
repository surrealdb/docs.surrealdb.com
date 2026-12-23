import { createContext, useContext, useEffect } from "react";
import type { NavSection } from "~/utils/navigation";
import type { ProductId } from "~/utils/product";

/** What a page hands to the menu that phones and tablets use. */
export interface MobilePageNavigation {
    /** The sidebar of the page. */
    navigation: NavSection[];
    /** The Get started sidebar of each product. */
    start: Record<ProductId, NavSection[]>;
}

/**
 * Lets a page hand its sidebar to the one menu that phones and tablets use.
 *
 * Below `lg` the header's menu button is the only way into the navigation.
 * The menu belongs to the frame, which is mounted once above every page group,
 * while the sidebar belongs to the page, so the page registers its sidebar
 * here and the frame shows it in the menu.
 */
const RegisterPageNavigation = createContext<(navigation: MobilePageNavigation | null) => void>(
    () => {},
);

export const PageNavigationProvider = RegisterPageNavigation.Provider;

/** Shows this page's sidebar in the mobile menu while the page is mounted. */
export function useMobilePageNavigation(
    navigation: NavSection[],
    start: Record<ProductId, NavSection[]>,
) {
    const register = useContext(RegisterPageNavigation);

    useEffect(() => {
        register({ navigation, start });
        return () => register(null);
    }, [navigation, start, register]);
}

let keepMenuOpenOnce = false;

/** Makes the next navigation leave the menu open, for a move the menu itself made. */
export function keepMenuOpenForNextNavigation() {
    keepMenuOpenOnce = true;
}

/** True once per call to `keepMenuOpenForNextNavigation`. */
export function consumeKeepMenuOpen(): boolean {
    const keep = keepMenuOpenOnce;
    keepMenuOpenOnce = false;
    return keep;
}
