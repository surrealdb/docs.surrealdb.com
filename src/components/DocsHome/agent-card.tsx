import { Anchor, Box, Code, Group, Tabs, Text, Tooltip, UnstyledButton } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Icon, iconArrowRight, iconCheck, iconCopy } from "@surrealdb/ui";
import { Fragment, type ReactNode, useState } from "react";
import { AgentBrand } from "~/components/AgentBrand";
import { AGENTS, SETUP_PROMPT, SKILLS_COMMAND } from "~/utils/agents";
import { trackEvent, trackSetupPromptCopy } from "~/utils/analytics";
import classes from "./style.module.scss";

/** Long enough to read the confirmation, short enough to be gone on the next glance. */
const COPIED_TIMEOUT = 2000;

/** Matches the URLs in the prompt, so they can be drawn in the accent colour. */
const URL_PATTERN = /(https?:\/\/[^\s)]+[^\s).,])/g;

/** One thing the card can show: the prompt, the skills command, or an agent's setup. */
interface CardEntry {
    value: string;
    text: string;
    /** Wraps the text to the card. Code scrolls instead. */
    prose?: boolean;
    /** A line under the text, with backticks around inline code. */
    caption?: string;
    cta: string;
    /** The foot's link while this entry is on screen. */
    link: { href: string; label: string };
}

const GENERAL_LINK = { href: "/docs/agents", label: "Setup for each agent" };

/** The two entries named by the tabs at the top of the card. */
const TAB_ENTRIES: (CardEntry & { label: string })[] = [
    {
        value: "prompt",
        label: "Agent prompt",
        text: SETUP_PROMPT,
        prose: true,
        cta: "docs_home_agent_prompt_copy",
        link: GENERAL_LINK,
    },
    {
        value: "skills",
        label: "Agent skills",
        text: SKILLS_COMMAND,
        caption: "Installs SurrealDB's Agent Skills into any agent that reads skills.",
        cta: "docs_home_agent_skills_copy",
        link: GENERAL_LINK,
    },
];

/** One entry per agent, chosen by its mark at the foot of the card. */
const AGENT_ENTRIES: (CardEntry & { name: string })[] = AGENTS.map((agent) => ({
    value: agent.id,
    name: agent.name,
    text: agent.setup.code,
    caption: agent.setup.where,
    cta: "docs_home_agent_config_copy",
    link: { href: `/docs/agents/${agent.id}`, label: `Full ${agent.name} setup` },
}));

const ENTRIES: CardEntry[] = [...TAB_ENTRIES, ...AGENT_ENTRIES];

/** Draws `text` with each URL in the accent colour. */
function withUrls(text: string): ReactNode {
    return text.split(URL_PATTERN).map((part, index) =>
        index % 2 === 1 ? (
            <span
                key={index}
                className={classes.agentUrl}
            >
                {part}
            </span>
        ) : (
            <Fragment key={index}>{part}</Fragment>
        ),
    );
}

/** Draws `text` with each backticked span as inline code. */
function withCode(text: string): ReactNode {
    return text
        .split("`")
        .map((part, index) =>
            index % 2 === 1 ? (
                <Code key={index}>{part}</Code>
            ) : (
                <Fragment key={index}>{part}</Fragment>
            ),
        );
}

function reportCopy(entry: CardEntry) {
    if (entry.value === "prompt") {
        trackSetupPromptCopy();
        return;
    }

    trackEvent("install_copy", {
        method: entry.value === "skills" ? "agent_skills" : `mcp_config_${entry.value}`,
        page: window.location.pathname,
    });
}

/**
 * The setup prompt beside the home page's title: the shortest route into
 * SurrealDB, which works in any coding agent. A second tab holds the Agent
 * Skills install command, and each agent's mark at the foot switches the card
 * to that agent's own configuration, for a reader who would rather set it up
 * without a prompt.
 */
export function HomeAgentCard() {
    const [value, setValue] = useState("prompt");
    const clipboard = useClipboard({ timeout: COPIED_TIMEOUT });
    const active = ENTRIES.find((entry) => entry.value === value) ?? ENTRIES[0];

    function select(next: string) {
        setValue(next);
        clipboard.reset();
    }

    return (
        <Box className={classes.agent}>
            <Tabs
                value={active.value}
                onChange={(next) => next && select(next)}
                classNames={{ list: classes.agentList, tab: classes.agentTab }}
            >
                <Group
                    className={classes.agentHeader}
                    justify="space-between"
                    wrap="nowrap"
                >
                    <Tabs.List>
                        {TAB_ENTRIES.map((entry) => (
                            <Tabs.Tab
                                key={entry.value}
                                value={entry.value}
                            >
                                {entry.label}
                            </Tabs.Tab>
                        ))}
                    </Tabs.List>
                    <Tooltip
                        label="Copied"
                        opened={clipboard.copied}
                        position="bottom"
                        withArrow
                    >
                        <UnstyledButton
                            className={classes.agentCopy}
                            data-cta={active.cta}
                            onClick={() => {
                                clipboard.copy(active.text);
                                reportCopy(active);
                            }}
                        >
                            <Icon
                                path={clipboard.copied ? iconCheck : iconCopy}
                                size="sm"
                            />
                            Copy
                        </UnstyledButton>
                    </Tooltip>
                </Group>
                {ENTRIES.map((entry) => (
                    <Tabs.Panel
                        key={entry.value}
                        value={entry.value}
                    >
                        <Box
                            component="pre"
                            className={classes.agentText}
                            data-prose={entry.prose || undefined}
                        >
                            {entry.prose ? withUrls(entry.text) : entry.text}
                        </Box>
                        {entry.caption && (
                            <Text className={classes.agentCaption}>{withCode(entry.caption)}</Text>
                        )}
                    </Tabs.Panel>
                ))}
            </Tabs>
            <Group
                className={classes.agentFoot}
                justify="space-between"
                wrap="nowrap"
                gap="sm"
            >
                <Group
                    gap={2}
                    wrap="nowrap"
                    role="group"
                    aria-label="Set up a specific agent"
                >
                    {AGENT_ENTRIES.map((entry) => (
                        <UnstyledButton
                            key={entry.value}
                            className={classes.agentMark}
                            aria-label={entry.name}
                            aria-pressed={entry.value === active.value}
                            title={entry.name}
                            onClick={() => select(entry.value)}
                        >
                            <AgentBrand
                                agent={entry.value}
                                size={16}
                            />
                        </UnstyledButton>
                    ))}
                </Group>
                <Anchor
                    href={active.link.href}
                    underline="never"
                    className={classes.moreLink}
                >
                    {active.link.label}
                    <Icon
                        path={iconArrowRight}
                        size="sm"
                    />
                </Anchor>
            </Group>
        </Box>
    );
}
