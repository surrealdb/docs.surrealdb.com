import { ActionIcon, Box, Button, CopyButton, Group, Popover, Text, Tooltip } from "@mantine/core";
import { Icon, iconCheck, iconChevronDown, iconConsole, iconCopy } from "@surrealdb/ui";
import { SKILLS_INSTALL_COMMAND } from "~/utils/agents";
import { trackEvent } from "~/utils/analytics";
import classes from "./style.module.scss";

/**
 * The button beside "Copy page" that opens the Agent Skills install command, shown
 * in full so a reader can select it or copy it with the button beside it.
 */
export function InstallSkillsButton() {
    return (
        <Popover
            width={540}
            position="bottom-end"
            withinPortal
            shadow="md"
            classNames={{ dropdown: classes.dropdown }}
            transitionProps={{ transition: "scale-y" }}
        >
            <Popover.Target>
                <Button
                    variant="light"
                    flex="none"
                    aria-label="Install skills"
                    leftSection={
                        <Icon
                            path={iconConsole}
                            size="sm"
                        />
                    }
                    rightSection={
                        <Icon
                            path={iconChevronDown}
                            size="sm"
                        />
                    }
                >
                    {/* A phone shows only the icon, so the page title keeps its room. */}
                    <Box
                        component="span"
                        visibleFrom="sm"
                    >
                        Install skills
                    </Box>
                </Button>
            </Popover.Target>
            <Popover.Dropdown>
                <Text
                    fz="sm"
                    mb="sm"
                    c="var(--surreal-text-secondary)"
                >
                    Run this in your project root to install SurrealDB's Agent Skills into any agent
                    that reads skills.
                </Text>
                <Group
                    className={classes.command}
                    wrap="nowrap"
                    gap="xs"
                >
                    <Box
                        component="code"
                        className={classes.code}
                    >
                        {SKILLS_INSTALL_COMMAND}
                    </Box>
                    <CopyButton value={SKILLS_INSTALL_COMMAND}>
                        {({ copied, copy }) => (
                            <Tooltip
                                label={copied ? "Copied" : "Copy"}
                                withArrow
                            >
                                <ActionIcon
                                    variant="subtle"
                                    flex="none"
                                    aria-label="Copy the install command"
                                    data-cta="docs_page_install_skills_copy"
                                    onClick={() => {
                                        copy();
                                        trackEvent("install_copy", {
                                            method: "agent_skills",
                                            page: window.location.pathname,
                                        });
                                    }}
                                >
                                    <Icon
                                        path={copied ? iconCheck : iconCopy}
                                        size="sm"
                                    />
                                </ActionIcon>
                            </Tooltip>
                        )}
                    </CopyButton>
                </Group>
            </Popover.Dropdown>
        </Popover>
    );
}
