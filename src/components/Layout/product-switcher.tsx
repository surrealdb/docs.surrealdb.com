import { Anchor, Box, Group, Stack, Text } from "@mantine/core";
import { Icon, iconCheck } from "@surrealdb/ui";
import { type MouseEvent, useState } from "react";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";
import { counterpartPath } from "~/utils/product-counterparts";
import { PRODUCT_ORDER, PRODUCTS, type ProductId } from "./products";
import classes from "./style.module.scss";

/**
 * Where switching to `id` goes from `pathname`: the page that covers the same
 * thing in that product, if `COUNTERPART_PAGES` lists one, and its home
 * otherwise. The current product links to its own home.
 */
function switchHref(id: ProductId, current: ProductId | undefined, pathname: string): string {
    if (!current || id === current) return PRODUCTS[id].homeHref;

    const path = counterpartPath(pathname, id);

    return path ? `/docs${path}` : PRODUCTS[id].homeHref;
}

export interface ProductWordmarkProps {
    current: ProductId;
}

/**
 * Wordmark for the documentation being read. Switching products lives in
 * the sidebar, so this only links back to the product's docs home. The
 * word is set as text rather than an image so it inherits the site's
 * typeface and colour in both themes.
 */
export function ProductWordmark({ current }: ProductWordmarkProps) {
    const product = PRODUCTS[current];

    return (
        <Anchor
            href={product.homeHref}
            underline="never"
            className={classes.productWordmark}
            aria-label={`${product.label} documentation home`}
        >
            <Text
                fz="xl"
                fw={500}
                lh={1}
                className={classes.productWordmarkLabel}
            >
                Docs
            </Text>
        </Anchor>
    );
}

export interface ProductSwitcherSegmentedProps {
    current: ProductId;
    /**
     * Makes the switch choose a product without leaving the page: the click
     * calls this with the product and the indicator follows `selected`, so a
     * menu can show the other product's links where it stands.
     */
    onSelect?: (id: ProductId) => void;
    /** The product the indicator is on while `onSelect` is given. Defaults to `current`. */
    selected?: ProductId;
}

/** How long the indicator takes to cross, and how long navigation waits for it. */
const SWITCH_DURATION = 280;

/**
 * Sidebar product switch. The fill is one indicator on the container, so
 * changing product slides it across rather than swapping two backgrounds.
 *
 * Switching products also changes page group, which remounts this component -
 * so a CSS transition alone would never be seen: the new page would simply
 * render with the indicator already moved. The click therefore moves the
 * indicator first and lets navigation follow once it has travelled. Without
 * JavaScript the anchors still navigate on their own.
 */
export function ProductSwitcherSegmented({
    current,
    onSelect,
    selected,
}: ProductSwitcherSegmentedProps) {
    const { urlPathname } = usePageContext();
    const [pending, setPending] = useState<ProductId | null>(null);
    const shown = onSelect ? (selected ?? current) : (pending ?? current);

    function handleSwitch(event: MouseEvent<HTMLElement>, id: ProductId) {
        if (onSelect) {
            event.preventDefault();
            onSelect(id);
            return;
        }

        if (id === current) return;

        event.preventDefault();
        setPending(id);
        setTimeout(() => navigate(switchHref(id, current, urlPathname)), SWITCH_DURATION);
    }

    return (
        <Group
            component="nav"
            aria-label="Switch documentation"
            gap={0}
            wrap="nowrap"
            className={classes.productSwitch}
            data-active-index={PRODUCT_ORDER.indexOf(shown)}
        >
            {PRODUCT_ORDER.map((id) => {
                const product = PRODUCTS[id];
                const active = id === shown;

                return (
                    <Anchor
                        key={id}
                        {...(onSelect
                            ? // A button, not a link: the router follows every link click
                              // before the handler can stop it.
                              { component: "button", type: "button", "aria-pressed": active }
                            : { href: switchHref(id, current, urlPathname) })}
                        onClick={(event) => handleSwitch(event, id)}
                        underline="never"
                        fz={15}
                        fw={500}
                        className={classes.productSwitchItem}
                        data-active={active || undefined}
                        aria-current={!onSelect && id === current ? "page" : undefined}
                    >
                        {product.shortLabel}
                    </Anchor>
                );
            })}
        </Group>
    );
}

export interface ProductListProps {
    /** Product to mark as current. Omit where no product is in scope. */
    current?: ProductId;
    label?: string;
}

/**
 * Every product as a described card. Used by the mobile navigation and by
 * the error page, where it doubles as a way out of a dead end.
 */
export function ProductList({ current, label = "Switch documentation" }: ProductListProps) {
    const { urlPathname } = usePageContext();

    return (
        <Box
            component="section"
            aria-label={label}
        >
            <Stack gap="xs">
                {PRODUCT_ORDER.map((id) => {
                    const product = PRODUCTS[id];
                    const active = id === current;

                    return (
                        <Anchor
                            key={id}
                            href={switchHref(id, current, urlPathname)}
                            underline="never"
                            className={classes.productListItem}
                            data-active={active || undefined}
                            aria-current={active ? "page" : undefined}
                        >
                            <Group
                                wrap="nowrap"
                                align="center"
                                gap="md"
                                p="sm"
                            >
                                <Stack
                                    gap={2}
                                    flex={1}
                                    miw={0}
                                >
                                    <Text
                                        fz="sm"
                                        fw={600}
                                        c="bright"
                                    >
                                        {product.label}
                                    </Text>
                                    <Text
                                        fz="xs"
                                        c="dimmed"
                                        lineClamp={2}
                                    >
                                        {product.description}
                                    </Text>
                                </Stack>
                                {active && (
                                    <Icon
                                        path={iconCheck}
                                        size="sm"
                                        aria-label="Current"
                                    />
                                )}
                            </Group>
                        </Anchor>
                    );
                })}
            </Stack>
        </Box>
    );
}
