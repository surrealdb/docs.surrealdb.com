import { ActionIcon } from "@mantine/core";
import { Icon, iconSidebar } from "@surrealdb/ui";
import classes from "./style.module.scss";

export interface SidebarToggleProps {
    collapsed: boolean;
    onToggle: () => void;
}

/**
 * Shows or hides the docs rail beside the content. With the rail open it sits
 * at the end of the rail's brand row; with the rail hidden it takes the same
 * place at the top of the page, so it does not move when pressed. Below `lg`
 * the rail lives in the top bar's menu and the button is not shown.
 */
export function SidebarToggle({ collapsed, onToggle }: SidebarToggleProps) {
    const label = collapsed ? "Show navigation" : "Hide navigation";

    return (
        <ActionIcon
            className={classes.button}
            variant="subtle"
            size={32}
            aria-label={label}
            aria-expanded={!collapsed}
            title={label}
            onClick={onToggle}
        >
            <Icon path={iconSidebar} />
        </ActionIcon>
    );
}
