import { Group, Menu, Text, UnstyledButton } from "@mantine/core";
import { Icon, iconCheck, iconChevronDown } from "@surrealdb/ui";
import { MAJOR_VERSIONS, selectMajorVersion, useMajorVersion } from "~/utils/major-version";
import classes from "./style.module.scss";

/**
 * Selects the SurrealDB major version the docs show. Pages keep one URL: each
 * renders the newest version on the server, and where an older one differs the
 * page holds both in tabs that this menu switches together. It also hides the
 * `<Since>` badges that the selected version makes redundant.
 *
 * It is drawn as a row of the rail, with the setting's name on the left and
 * its value on the right, and opens a menu as wide as the row.
 */
export function VersionMenu() {
    const current = useMajorVersion();
    const latest = MAJOR_VERSIONS[0];

    return (
        <Menu
            width="target"
            position="bottom-start"
            offset={4}
            transitionProps={{ transition: "pop-top-left" }}
        >
            <Menu.Target>
                <UnstyledButton
                    className={classes.trigger}
                    aria-label={`SurrealDB version: ${current.major}.x`}
                >
                    <Text
                        component="span"
                        fz="sm"
                        inherit
                    >
                        Version
                    </Text>
                    <Group
                        component="span"
                        gap={6}
                        wrap="nowrap"
                        className={classes.value}
                    >
                        {`${current.major}.x`}
                        <Icon
                            path={iconChevronDown}
                            size="sm"
                            className={classes.chevron}
                        />
                    </Group>
                </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
                {MAJOR_VERSIONS.map((version) => {
                    const selected = current.major === version.major;

                    return (
                        <Menu.Item
                            key={version.major}
                            onClick={() => selectMajorVersion(version)}
                            aria-current={selected || undefined}
                            leftSection={
                                <Icon
                                    path={selected ? iconCheck : ""}
                                    size="sm"
                                />
                            }
                            rightSection={
                                version === latest && (
                                    <Text
                                        component="span"
                                        fz="xs"
                                        c="dimmed"
                                    >
                                        Latest
                                    </Text>
                                )
                            }
                        >
                            {version.label}
                        </Menu.Item>
                    );
                })}
            </Menu.Dropdown>
        </Menu>
    );
}
