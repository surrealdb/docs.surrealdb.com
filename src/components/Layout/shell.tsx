import { Box, Drawer } from "@mantine/core";
import { SidebarToggle } from "~/components/SidebarToggle";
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
    /** Hide the rail and give its column to the content, from `lg` up. */
    sidebarCollapsed?: boolean;
    /** Shows the button that hides and shows the rail, which calls this. */
    onToggleSidebar?: () => void;
}

/**
 * The rail-and-content grid shared by the docs pages, the labs index and the
 * error page, so all of them put the rail in the same place. The rail sits on
 * the canvas; the content column holds the page's panels.
 */
export function Shell({ rail, children, sidebarCollapsed = false, onToggleSidebar }: ShellProps) {
    const toggle = onToggleSidebar && (
        <SidebarToggle
            collapsed={sidebarCollapsed}
            onToggle={onToggleSidebar}
        />
    );

    return (
        <Box
            className={classes.shell}
            data-sidebar-collapsed={sidebarCollapsed || undefined}
        >
            <DocsRail
                visibleFrom="lg"
                brandAction={toggle}
            >
                {rail}
            </DocsRail>
            <Box className={classes.shellMain}>
                {toggle && sidebarCollapsed && (
                    <Box
                        className={classes.shellToggle}
                        visibleFrom="lg"
                    >
                        {toggle}
                    </Box>
                )}
                {children}
            </Box>
        </Box>
    );
}

export interface ShellPanelProps {
    children: React.ReactNode;
    /** Sets the panel's content in a narrower column, for running text. */
    measure?: boolean;
}

/**
 * The content panel: one surface inset from the window and rounded on every
 * corner, on the canvas the rail and the page aside sit on.
 */
export function ShellPanel({ children, measure = false }: ShellPanelProps) {
    return (
        <Box className={classes.panel}>
            <Box
                className={classes.panelInner}
                data-measure={measure || undefined}
            >
                {children}
            </Box>
        </Box>
    );
}

export interface ShellContentProps {
    children: React.ReactNode;
}

/** A page's content on one panel, without a page aside beside it. */
export function ShellContent({ children }: ShellContentProps) {
    return (
        <Box className={classes.contentArea}>
            <Box className={classes.contentColumn}>
                <ShellPanel>{children}</ShellPanel>
            </Box>
        </Box>
    );
}
