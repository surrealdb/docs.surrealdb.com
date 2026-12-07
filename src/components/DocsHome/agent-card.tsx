import { Anchor, Box, Group, Tabs, Tooltip, UnstyledButton } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Icon, iconArrowRight, iconCheck, iconCopy } from "@surrealdb/ui";
import { Fragment, useState } from "react";
import { AgentBrand } from "~/components/AgentBrand";
import { AGENTS, SETUP_PROMPT, SKILLS_COMMAND } from "~/utils/agents";
import { trackEvent, trackSetupPromptCopy } from "~/utils/analytics";
import classes from "./style.module.scss";

/** Long enough to read the confirmation, short enough to be gone on the next glance. */
const COPIED_TIMEOUT = 2000;

/** Matches the URLs in the prompt, so they can be drawn in the accent colour. */
const URL_PATTERN = /(https?:\/\/[^\s)]+[^\s).,])/g;

/** The agents whose marks the card's foot shows, as a hint of the full list. */
const FOOT_AGENTS = AGENTS.slice(0, 5);

interface CardTab {
    value: "prompt" | "skills";
    label: string;
    text: string;
    cta: string;
}

const TABS: CardTab[] = [
    {
        value: "prompt",
        label: "Agent prompt",
        text: SETUP_PROMPT,
        cta: "docs_home_agent_prompt_copy",
    },
    {
        value: "skills",
        label: "Agent skills",
        text: SKILLS_COMMAND,
        cta: "docs_home_agent_skills_copy",
    },
];

/** Draws `text` with each URL in the accent colour. */
function withUrls(text: string) {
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

function reportCopy(tab: CardTab) {
    if (tab.value === "prompt") {
        trackSetupPromptCopy();
        return;
    }

    trackEvent("install_copy", { method: "agent_skills", page: window.location.pathname });
}

/**
 * The setup prompt beside the home page's title: the shortest route into
 * SurrealDB, which works in any coding agent. A second tab holds the Agent
 * Skills install command, and the foot links to each agent's own steps.
 */
export function HomeAgentCard() {
    const [value, setValue] = useState<CardTab["value"]>("prompt");
    const clipboard = useClipboard({ timeout: COPIED_TIMEOUT });
    const active = TABS.find((tab) => tab.value === value) ?? TABS[0];

    return (
        <Box className={classes.agent}>
            <Tabs
                value={active.value}
                onChange={(next) => {
                    setValue(next as CardTab["value"]);
                    clipboard.reset();
                }}
                classNames={{ list: classes.agentList, tab: classes.agentTab }}
            >
                <Group
                    className={classes.agentHeader}
                    justify="space-between"
                    wrap="nowrap"
                >
                    <Tabs.List>
                        {TABS.map((tab) => (
                            <Tabs.Tab
                                key={tab.value}
                                value={tab.value}
                            >
                                {tab.label}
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
                {TABS.map((tab) => (
                    <Tabs.Panel
                        key={tab.value}
                        value={tab.value}
                    >
                        <Box
                            component="pre"
                            className={classes.agentText}
                        >
                            {withUrls(tab.text)}
                        </Box>
                    </Tabs.Panel>
                ))}
            </Tabs>
            <Group
                className={classes.agentFoot}
                justify="space-between"
                wrap="nowrap"
            >
                <Group
                    gap={6}
                    wrap="nowrap"
                    aria-hidden
                >
                    {FOOT_AGENTS.map((agent) => (
                        <AgentBrand
                            key={agent.id}
                            agent={agent.id}
                            size={16}
                        />
                    ))}
                </Group>
                <Anchor
                    href="/docs/agents"
                    underline="never"
                    className={classes.moreLink}
                >
                    Setup for each agent
                    <Icon
                        path={iconArrowRight}
                        size="sm"
                    />
                </Anchor>
            </Group>
        </Box>
    );
}
