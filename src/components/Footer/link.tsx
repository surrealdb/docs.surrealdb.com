import { Anchor, type AnchorProps } from "@mantine/core";
import type { PropsWithChildren } from "react";
import classes from "./style.module.scss";

interface FooterLinkProps extends PropsWithChildren<AnchorProps> {
    href: string;
}

/**
 * Footer link: small secondary text with no underline, which takes the
 * product's colour on hover.
 */
export function FooterLink({ children, href, ...props }: FooterLinkProps) {
    const isExternal = href.startsWith("http");

    return (
        <Anchor
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer external" : undefined}
            underline="never"
            className={classes.link}
            {...props}
        >
            {children}
        </Anchor>
    );
}
