import { Menu, Text, UnstyledButton } from "@mantine/core";
import { Icon, iconCheck, iconChevronDown } from "@surrealdb/ui";
import { usePageContext } from "vike-react/usePageContext";
import { MAJOR_VERSIONS, selectMajorVersion, useMajorVersion } from "~/utils/major-version";
import classes from "./style.module.scss";

/**
 * Selects the SurrealDB major version the docs show. Pages keep one URL: each
 * renders the newest version on the server, and where an older one differs the
 * page holds both in tabs that this menu switches together. It also hides the
 * `<Since>` badges that the selected version makes redundant.
 *
 * It sits at the far end of the rail's "Overview" heading, as a small label
 * with a chevron that opens the list of versions. Learn pages describe the
 * latest version only, so there it is a label that names that version.
 */
export function VersionMenu() {
    const current = useMajorVersion();
    const latest = MAJOR_VERSIONS[0];
    const { urlPathname } = usePageContext();

    if (/^\/learn(\/|$)/.test(urlPathname)) {
        return (
            <Text
                component="span"
                className={classes.label}
                title="Learn describes the latest version"
            >
                {`v${latest?.major}.x`}
            </Text>
        );
    }

    return (
        <Menu
            width={200}
            position="bottom-end"
            offset={4}
            transitionProps={{ transition: "pop-top-right" }}
        >
            <Menu.Target>
                <UnstyledButton
                    className={classes.trigger}
                    aria-label={`SurrealDB version: ${current.major}.x`}
                >
                    {`v${current.major}.x`}
                    <Icon
                        path={iconChevronDown}
                        size="xs"
                        className={classes.chevron}
                    />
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
