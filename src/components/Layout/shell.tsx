import { Box, Drawer } from "@mantine/core";
import { Footer } from "~/components/Footer";
import { DocsRail } from "./rail";
import classes from "./style.module.scss";

export interface ShellDrawerProps {
    opened: boolean;
    onClose: () => void;
    children: React.ReactNode;
}

/** Mobile drawer for a shell's rail, shown below `lg`. */
export function ShellDrawer({ opened, onClose, children }: ShellDrawerProps) {
    return (
        <Drawer
            opened={opened}
            onClose={onClose}
            size="325px"
            hiddenFrom="lg"
            withCloseButton={false}
        >
            {children}
        </Drawer>
    );
}

export interface ShellProps {
    /** The rail's middle, shown beside the content from `lg` up. */
    rail: React.ReactNode;
    children: React.ReactNode;
}

/**
 * The rail-and-content grid shared by the docs pages, the labs index and the
 * error page, so all of them put the rail in the same place. The rail sits on
 * the canvas; the content column holds the page's panels.
 */
export function Shell({ rail, children }: ShellProps) {
    return (
        <Box className={classes.shell}>
            <DocsRail visibleFrom="lg">{rail}</DocsRail>
            <Box className={classes.shellMain}>{children}</Box>
        </Box>
    );
}

export interface ShellPanelProps {
    children: React.ReactNode;
    /** A smaller panel for a strip of controls under the page, such as the feedback buttons. */
    compact?: boolean;
}

/**
 * The content panel: one surface inset from the window and rounded on every
 * corner, on the canvas the rail and the page aside sit on.
 */
export function ShellPanel({ children, compact }: ShellPanelProps) {
    return (
        <Box className={classes.panel}>
            <Box
                className={classes.panelInner}
                data-compact={compact || undefined}
            >
                {children}
            </Box>
        </Box>
    );
}

export interface ShellContentProps {
    children: React.ReactNode;
}

/** A page's content on one panel, without a page aside beside it, and the footer under it. */
export function ShellContent({ children }: ShellContentProps) {
    return (
        <Box className={classes.contentArea}>
            <Box className={classes.contentColumn}>
                <ShellPanel>{children}</ShellPanel>
                <Footer />
            </Box>
        </Box>
    );
}
