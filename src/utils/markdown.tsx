import {
    extractHeadings,
    type MarkdownComponents,
    type MediaDescriptor,
    markdownSourceFromString,
    mergeMarkdownComponents,
    parseMarkdownTree,
} from "@surrealdb/ui";
import { AgentPicker } from "~/components/AgentPicker";
import { AgentPrompt } from "~/components/AgentPrompt";
import { Boxes } from "~/components/Boxes";
import { CodeSetup } from "~/components/CodeSetup";
import { CodeWithOutput } from "~/components/CodeWithOutput";
import { DemoEmbed } from "~/components/DemoEmbed";
import { Details } from "~/components/Details";
import {
    AgentCard,
    AgentTiles,
    HomeHero,
    HomeRow,
    HomeSection,
    HomeTile,
    HomeTiles,
    SdkTiles,
} from "~/components/DocsHome";
import { Edition } from "~/components/Edition";
import { FolderCards } from "~/components/FolderCards";
import { IconBox } from "~/components/IconBox";
import { OptionsTable } from "~/components/OptionsTable";
import { QueryMethods } from "~/components/QueryMethods";
import { SdkCards } from "~/components/SdkCards";
import { SectionCards } from "~/components/SectionCards";
import { ShowcaseCard } from "~/components/ShowcaseCard";
import { Since } from "~/components/Since";
import { StatementPicker } from "~/components/StatementPicker";
import { SurrealistMini } from "~/components/SurrealistMini";
import { Synopsis } from "~/components/Synopsis";
import { Tabs } from "~/components/Tabs";
import { Verdict } from "~/components/Verdict";
import { Version } from "~/components/Version";
import { VersionBlock } from "~/components/VersionBlock";
import { getIconScope } from "~/lib/icon-scope";
import { getImageUrl } from "./image-urls";

export type DocHeading = ReturnType<typeof extractHeadings>[number];

// Same pattern as @surrealdb/ui CodeBlock: strip leading language-test block comments.
const LANGUAGE_TEST_COMMENT =
    /^(?:[ \t]*\r?\n)*(?:\/\*\*([\s\S]*?)\*\/(?:[ \t]*\r?\n)*)?([ \t]*[^\r\n][\s\S]*)$/;

const FENCED_CODE_BLOCK = /(```[^\n]*\n)([\s\S]*?)(```)/g;

function stripLanguageTestComment(code: string): string {
    const match = code.match(LANGUAGE_TEST_COMMENT);
    if (!match) {
        return code;
    }

    return match[2] ?? code;
}

export function stripLanguageTestComments(markdown: string): string {
    return markdown.replace(FENCED_CODE_BLOCK, (_match, fence, body, closing) => {
        return `${fence}${stripLanguageTestComment(body)}${closing}`;
    });
}

export function stripLeadingH1(markdown: string): string {
    const tree = parseMarkdownTree(markdown);
    const source = markdownSourceFromString(markdown);
    const first = tree.topNode.firstChild;

    if (!first?.name.startsWith("ATXHeading")) {
        return markdown;
    }

    const level = Number.parseInt(first.name.slice("ATXHeading".length), 10);
    if (level !== 1) {
        return markdown;
    }

    const line = source.lineAt(first.from);
    return source.slice(line.to, source.length).replace(/^\n+/, "");
}

/** Quote `light` / `dark` keys and strip trailing commas inside `icon={{ … }}` so the value is valid JSON. */
function quoteIconObjectKeys(markdown: string): string {
    return markdown.replace(/icon=\{\{([\s\S]*?)\}\}/g, (_match, inner: string) => {
        const quoted = inner.replace(/\b(light|dark)\s*:/g, '"$1":').replace(/,(\s*)$/, "$1");
        return `icon={{${quoted}}}`;
    });
}

/** Replace icon scope identifiers with quoted URL strings for JSX JSON attributes. */
function injectIconScope(markdown: string): string {
    const scope = getIconScope();
    let result = quoteIconObjectKeys(markdown);

    for (const [name, url] of Object.entries(scope)) {
        if (typeof url !== "string") continue;
        result = result.replace(new RegExp(`\\b${name}\\b`, "g"), JSON.stringify(url));
    }

    return result;
}

const SYNOPSIS_BLOCK = /<Synopsis((?:\s[^>]*)?)>([\s\S]*?)<\/Synopsis>/g;

/** Remove blank leading/trailing lines and the common indentation of a block body. */
function dedent(body: string): string {
    const lines = body.split("\n");

    while (lines.length > 0 && (lines[0] ?? "").trim() === "") {
        lines.shift();
    }

    while (lines.length > 0 && (lines[lines.length - 1] ?? "").trim() === "") {
        lines.pop();
    }

    const indents = lines
        .filter((line) => line.trim() !== "")
        .map((line) => line.match(/^[ \t]*/)?.[0].length ?? 0);

    const indent = indents.length > 0 ? Math.min(...indents) : 0;
    return lines.map((line) => line.slice(indent).trimEnd()).join("\n");
}

/**
 * Move the body of a `<Synopsis>` block into its `command` attribute.
 *
 * Component children are parsed as inline markdown, which eats the notation a usage
 * line depends on: `[NAME]` loses its brackets and `<TYPE>` is dropped as an unknown
 * tag. Attribute values are never parsed as markdown, so the body is relocated before
 * the document is parsed and reaches the renderer verbatim.
 */
function inlineSynopsisCommands(markdown: string): string {
    return markdown.replace(SYNOPSIS_BLOCK, (match, attributes: string, body: string) => {
        if (/\bcommand\s*=/.test(attributes)) {
            return match;
        }

        const command = dedent(body);
        if (command === "") {
            return match;
        }

        return `<Synopsis${attributes} command={${JSON.stringify(command)}} />`;
    });
}

/**
 * A fence title that marks the block as the result of the block above it.
 *
 * `output` matches anywhere in the title, because a qualifier carries information a
 * bare label cannot: `Example output` says incidental values such as a generated
 * record id or a datetime differ on each run, and `Possible output` that the result
 * itself is random. `Response` and `Result` have to be anchored, because several code blocks are
 * titled for what they do with a response - `Handle Individual Responses`,
 * `Map results onto a dataclass` - and pairing one of those would attach a second
 * example to the first as though it were its output.
 */
const OUTPUT_TITLE = /\btitle="(?:[^"]*\boutput\b[^"]*|(?:Response|Result)\b[^"]*)"/i;

/** Opening fence marker of a line, or `null` when the line does not open a fence. */
function fenceMarker(line: string): string | null {
    return line.match(/^(`{3,}|~{3,})/)?.[1] ?? null;
}

/** Index of the closing fence line, and whether the fence closed at all. */
function readFence(
    lines: string[],
    open: number,
    marker: string,
): { end: number; unterminated: boolean } {
    const closing = new RegExp(`^${marker[0] === "`" ? "`" : "~"}{${marker.length},}\\s*$`);

    for (let i = open + 1; i < lines.length; i++) {
        if (closing.test(lines[i] ?? "")) {
            return { end: i, unterminated: false };
        }
    }

    return { end: lines.length - 1, unterminated: true };
}

/**
 * Wrap a code fence and the output fence that follows it in `<CodeWithOutput>`, so the
 * pair renders as one block with a divider rather than as two separate blocks.
 *
 * Both fences still render through the viewer's own code path - the wrapper only
 * supplies the surrounding chrome - so a paired block is highlighted and spaced like
 * every other fence on the page, and its copy button still yields the code alone.
 *
 * The pairing is deliberately confined to the render path. `composeRawMarkdown` shares
 * only the strip passes, so the `.md` endpoints and `llms-full.txt` keep the two fences
 * an agent can tell apart: runnable code in one, the result it produces in the other.
 */
export function wrapOutputPairs(markdown: string): string {
    const lines = markdown.split("\n");
    const out: string[] = [];
    let i = 0;

    while (i < lines.length) {
        const marker = fenceMarker(lines[i] ?? "");

        if (!marker) {
            out.push(lines[i] ?? "");
            i++;
            continue;
        }

        const code = readFence(lines, i, marker);
        const gap = (lines[code.end + 1] ?? "").trim() === "" ? 1 : 0;
        const outputOpen = code.end + 1 + gap;
        const outputMarker = fenceMarker(lines[outputOpen] ?? "");
        const output = outputMarker === null ? null : readFence(lines, outputOpen, outputMarker);

        const pairs =
            !code.unterminated &&
            output !== null &&
            !output.unterminated &&
            !OUTPUT_TITLE.test(lines[i] ?? "") &&
            OUTPUT_TITLE.test(lines[outputOpen] ?? "");

        if (!pairs || output === null) {
            out.push(...lines.slice(i, code.end + 1));
            i = code.end + 1;
            continue;
        }

        out.push(
            "<CodeWithOutput>",
            "",
            ...lines.slice(i, code.end + 1),
            "",
            ...lines.slice(outputOpen, output.end + 1),
            "",
            "</CodeWithOutput>",
        );
        i = output.end + 1;
    }

    return out.join("\n");
}

/**
 * A comment line that opens a SurrealQL example's setup statements: `-- Setup`, on
 * its own or followed by `from ...` or a colon. Other comments that start with the
 * word, such as `-- Setup accounts` inside a transaction, are part of the example.
 */
const SETUP_LABEL = /^\s*--\s*Setup(?:\s*$|\s+from\b|:)/;

/**
 * The lines of a SurrealQL fence body that hold its setup: from a `-- Setup` comment
 * to the line before the first blank line after it, as 1-based line numbers. `null`
 * when the body has no setup, or only the label.
 */
export function setupRange(body: string[]): { from: number; to: number } | null {
    const label = body.findIndex((line) => SETUP_LABEL.test(line));
    if (label < 0) return null;

    const blank = body.findIndex((line, i) => i > label && line.trim() === "");
    const last = (blank < 0 ? body.length : blank) - 1;

    return last > label ? { from: label + 1, to: last + 1 } : null;
}

/**
 * Wrap a SurrealQL fence whose code starts with setup statements in `<CodeSetup>`,
 * which shows the setup collapsed under its `-- Setup` label until a reader opens it.
 *
 * Examples copy in the records and definitions they need so that each runs on its
 * own, but on a page where the point is the query, the setup can bury it. Hiding it
 * at render time keeps the code itself whole: the fence still renders through the
 * viewer's own code path, its copy button still yields the full example, and, as
 * with `wrapOutputPairs`, the `.md` endpoints never see the wrapper.
 *
 * Runs after `wrapOutputPairs`, which needs a code fence and its output fence to be
 * adjacent lines.
 */
export function wrapSetupSections(markdown: string): string {
    const lines = markdown.split("\n");
    const out: string[] = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i] ?? "";
        const marker = fenceMarker(line);

        if (!marker) {
            out.push(line);
            i++;
            continue;
        }

        const fence = readFence(lines, i, marker);
        const block = lines.slice(i, fence.end + 1);
        const range =
            !fence.unterminated && /^(`{3,}|~{3,})surql\b/.test(line)
                ? setupRange(lines.slice(i + 1, fence.end))
                : null;

        if (range) {
            out.push(
                `<CodeSetup from="${range.from}" to="${range.to}">`,
                "",
                ...block,
                "",
                "</CodeSetup>",
            );
        } else {
            out.push(...block);
        }
        i = fence.end + 1;
    }

    return out.join("\n");
}

export function resolveMarkdown(markdown: string) {
    const content = injectIconScope(
        inlineSynopsisCommands(
            wrapSetupSections(wrapOutputPairs(stripLanguageTestComments(stripLeadingH1(markdown)))),
        ),
    );
    const tree = parseMarkdownTree(content);
    const source = markdownSourceFromString(content);
    const headings = extractHeadings(tree, source);

    return { content, headings };
}

export function resolveImageDescriptor(node: MediaDescriptor): MediaDescriptor {
    if (node.src.startsWith("@ui/")) {
        const resolved = getImageUrl(node.src);

        return {
            ...node,
            src: resolved ?? node.src,
            darkSrc: undefined,
        };
    }

    return {
        ...node,
        src: getImageUrl(node.src) ?? node.src,
        darkSrc: node.darkSrc ? (getImageUrl(node.darkSrc) ?? node.darkSrc) : node.darkSrc,
    };
}

export function registerMarkdownComponents(): MarkdownComponents {
    return mergeMarkdownComponents({
        // The docs home: its hero, its rows, and what goes in them.
        HomeHero: { component: HomeHero, block: true },
        HomeRow: { component: HomeRow, block: true, preserveNewlines: false },
        HomeTiles: { component: HomeTiles, block: true, preserveNewlines: false },
        HomeTile: { component: HomeTile, block: true },
        HomeSection: { component: HomeSection, block: true },
        SdkTiles: { component: SdkTiles, block: true },
        AgentTiles: { component: AgentTiles, block: true },
        AgentPicker: { component: AgentPicker, block: true },
        QueryMethods: { component: QueryMethods, block: true },
        StatementPicker: { component: StatementPicker, block: true },
        SdkCards: { component: SdkCards, block: true },
        AgentPrompt: { component: AgentPrompt, block: true },
        AgentCard: { component: AgentCard, block: true },
        IconBox: { component: IconBox, block: true },
        Boxes: { component: Boxes, block: true, preserveNewlines: false },
        SectionCards: { component: SectionCards, block: true, preserveNewlines: false },
        FolderCards: { component: FolderCards, block: true },
        CodeSetup: { component: CodeSetup, block: true, preserveNewlines: false },
        CodeWithOutput: { component: CodeWithOutput, block: true, preserveNewlines: false },
        // A showcase demo: its own finished page, framed on the card surface
        // with tabs between its pages. A raw <iframe> would be stripped.
        DemoEmbed: { component: DemoEmbed, block: true },
        // A block that stays closed under a summary line, such as a long example
        Details: { component: Details, block: true },
        ShowcaseCard: { component: ShowcaseCard, block: true },
        Synopsis: { component: Synopsis, block: true },
        // Overrides the kit's Tabs so that groups sharing a syncKey switch
        // together on the same page, which the header's version menu needs.
        Tabs: { component: Tabs, block: true },
        OptionsTable: { component: OptionsTable, block: true },
        Edition: { component: Edition },
        // Overrides the kit's Since: markdown puts the badge inside <p>, and
        // the kit's renders a div there, which breaks hydration site-wide.
        Since: { component: Since },
        // Wraps the kit's embed so it sits on the card surface; the iframe's
        // own background cannot be styled from here.
        SurrealistMini: { component: SurrealistMini, block: true },
        Verdict: { component: Verdict },
        Version: { component: Version },
        VersionBlock: { component: VersionBlock, block: true },
    });
}
