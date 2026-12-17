import { Anchor, Box, Code, Group, Tabs, Text, Tooltip, UnstyledButton } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Icon, iconArrowRight, iconCheck, iconCopy } from "@surrealdb/ui";
import { Fragment, type ReactNode, useState } from "react";
import { AgentBrand } from "~/components/AgentBrand";
import {
    AGENT_MEMORY_SETUP_PROMPT,
    AGENT_MEMORY_SETUPS,
    AGENT_MEMORY_SKILLS_COMMAND,
    AGENTS,
    SETUP_PROMPT,
    SKILLS_COMMAND,
} from "~/utils/agents";
import { trackEvent, trackSetupPromptCopy } from "~/utils/analytics";
import type { ProductId } from "~/utils/product";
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

/** The entries of one product's card, as the card lays them out. */
interface CardEntries {
    /** The two entries named by the tabs at the top of the card. */
    tabs: (CardEntry & { label: string })[];
    /** One entry per agent, chosen by its mark at the foot of the card. */
    agents: (CardEntry & { name: string })[];
}

const SKILLS_CAPTION = "Installs SurrealDB's Agent Skills into any agent that reads skills.";

const SURREALDB_LINK = { href: "/docs/agents", label: "Setup for each agent" };

const SURREALDB_ENTRIES: CardEntries = {
    tabs: [
        {
            value: "prompt",
            label: "Agent prompt",
            text: SETUP_PROMPT,
            prose: true,
            cta: "docs_home_agent_prompt_copy",
            link: SURREALDB_LINK,
        },
        {
            value: "skills",
            label: "Agent skills",
            text: SKILLS_COMMAND,
            caption: SKILLS_CAPTION,
            cta: "docs_home_agent_skills_copy",
            link: SURREALDB_LINK,
        },
    ],
    agents: AGENTS.map((agent) => ({
        value: agent.id,
        name: agent.name,
        text: agent.setup.code,
        caption: agent.setup.where,
        cta: "docs_home_agent_config_copy",
        link: { href: `/docs/agents/${agent.id}`, label: `Full ${agent.name} setup` },
    })),
};

const AGENT_MEMORY_LINK = {
    href: "/docs/agent-memory/integrations/mcp-server/install",
    label: "Setup for each agent",
};

const AGENT_MEMORY_ENTRIES: CardEntries = {
    tabs: [
        {
            value: "prompt",
            label: "Agent prompt",
            text: AGENT_MEMORY_SETUP_PROMPT,
            prose: true,
            cta: "docs_agent_prompt_agent_memory_copy",
            link: AGENT_MEMORY_LINK,
        },
        {
            value: "skills",
            label: "Agent skills",
            text: AGENT_MEMORY_SKILLS_COMMAND,
            caption:
                "Installs the Agent Memory skill from SurrealDB's Agent Skills into any agent that reads skills.",
            cta: "docs_agent_memory_agent_skills_copy",
            link: AGENT_MEMORY_LINK,
        },
    ],
    agents: AGENTS.flatMap((agent) => {
        const setup = AGENT_MEMORY_SETUPS[agent.id];
        return setup
            ? [
                  {
                      value: agent.id,
                      name: agent.name,
                      text: setup.code,
                      caption: setup.where,
                      cta: "docs_agent_memory_agent_config_copy",
                      link: { href: setup.href, label: `Full ${agent.name} setup` },
                  },
              ]
            : [];
    }),
};

const PRODUCT_ENTRIES: Record<ProductId, CardEntries> = {
    surrealdb: SURREALDB_ENTRIES,
    "agent-memory": AGENT_MEMORY_ENTRIES,
};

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
    if (entry.text === SETUP_PROMPT) {
        trackSetupPromptCopy();
        return;
    }

    // The Agent Memory prompt reports through its `data-cta` alone.
    if (entry.value === "prompt") return;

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
 * without a prompt. `product` picks whose setup the card shows; Agent Memory's
 * Get started page shows its own as `<AgentCard product="agent-memory" />`.
 */
export function HomeAgentCard({ product = "surrealdb" }: { product?: ProductId }) {
    const [value, setValue] = useState("prompt");
    const clipboard = useClipboard({ timeout: COPIED_TIMEOUT });
    const { tabs, agents } = PRODUCT_ENTRIES[product] ?? SURREALDB_ENTRIES;
    const entries: CardEntry[] = [...tabs, ...agents];
    const active = entries.find((entry) => entry.value === value) ?? entries[0];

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
                        {tabs.map((entry) => (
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
                {entries.map((entry) => (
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
                    {agents.map((entry) => (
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
