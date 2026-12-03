/**
 * One-off audit: which links promise something and land on a page that only
 * points somewhere else?
 *
 * A link such as the "Studio Sandbox" card sounds like the thing itself, and a
 * reader clicks it to use Studio. If it lands on a short page whose one job is
 * to link on to Studio, the click cost a page load and told the reader nothing.
 * The shorter path is to link the destination directly, or to give the page
 * content of its own.
 *
 * This reads the repository only. For each content page it counts the prose
 * words (frontmatter, code, headings and link targets left out) and lists the
 * links it carries. A page with a code block, a table or an image has content of
 * its own and is skipped, unless `--all` is given. A page is a pass-through when it has few prose words and at
 * least one link that leaves it: an external link, or an internal link whose
 * label shares a word with the page's own title. Each pass-through is listed
 * with every link that reaches it and the label that link uses.
 *
 * It lists candidates and does not decide: a short page can be a deliberate
 * peer in a set, and a hub exists to link on. Read the list, then fix links by
 * hand.
 *
 * With `--wording` it checks what a link says instead of how short its target
 * is. A link's label, and the description on a card, are a claim about the page
 * behind it. Each claim is compared with the target's title, description,
 * headings, address and opening words, and a claim that shares no significant
 * word with them is listed. The comparison is by shared words only, so it finds
 * labels that name something else, not labels that are close but loose.
 *
 * Usage: bun scripts/link-audit/audit.ts [--words N] [--all] [--wording]
 */

import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { CONTENT_DIR, pagesFor, readCollections, SITE } from "../lib/docs-pages.mjs";

const args = process.argv.slice(2);
const wordLimit = Number(args[args.indexOf("--words") + 1]) || 120;
const showAll = args.includes("--all");
const wording = args.includes("--wording");

interface Link {
    /** A card's description, which says what the target holds. */
    claim?: string;
    label: string;
    href: string;
    line: number;
}

interface Page {
    url: string;
    /** Whether the page holds anything a link would not stand in for: code, a table or an image. */
    substantial: boolean;
    file: string;
    title: string;
    /** Title, description, headings, address and opening words: what the page says about itself. */
    about: string;
    words: number;
    links: Link[];
}

/** Drop frontmatter, fenced code and HTML comments, keeping everything a reader sees. */
function body(source: string): string[] {
    // Frontmatter becomes blank lines, so a line number is the line in the file.
    const lines = source
        .replace(/^---\n[\s\S]*?\n---\n/, (front) => "\n".repeat(front.split("\n").length - 1))
        .split("\n");
    const kept: string[] = [];
    let fence: string | undefined;

    for (const line of lines) {
        const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];

        if (marker) {
            if (!fence) fence = marker;
            else if (marker[0] === fence[0] && marker.length >= fence.length) fence = undefined;
            kept.push("");
            continue;
        }

        kept.push(fence ? "" : line);
    }

    return kept;
}

const MARKDOWN_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

function linksIn(lines: string[]): Link[] {
    const links: Link[] = [];
    const text = lines.join("\n");

    for (const [index, line] of lines.entries()) {
        for (const match of line.matchAll(MARKDOWN_LINK)) {
            links.push({ label: match[1].replace(/[*_`]/g, ""), href: match[2], line: index + 1 });
        }
    }

    // A card component states its label as `title` and its target as `href`.
    for (const match of text.matchAll(/<(?:IconBox|LinkCard)\b[^>]*?>/gs)) {
        const title = match[0].match(/\btitle="([^"]+)"/)?.[1];
        const href = match[0].match(/\bhref="([^"]+)"/)?.[1];

        if (title && href) {
            const line = text.slice(0, match.index).split("\n").length;
            const claim = match[0].match(/\bdescription="([^"]+)"/)?.[1];
            links.push({ label: title, href, line, claim });
        }
    }

    return links;
}

function wordsOf(text: string): string[] {
    const prose = text
        .replace(/<[^>]+>/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/[`*_>|#-]/g, " ");

    return prose.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
}

function wordsIn(lines: string[]): number {
    return wordsOf(lines.filter((line) => !/^\s*#{1,6}\s/.test(line)).join(" ")).length;
}

/** A fenced block, an image, a component that renders content, or a table row. */
const SUBSTANCE =
    /^\s*(`{3,}|~{3,})|<(img|Tabs|Synopsis|OptionsTable|DemoEmbed|YouTube|SurrealistMini)\b|^\s*\|.+\|\s*$/m;

function aboutPage(page: { title: string; description: string; url: string }, lines: string[]) {
    const headings = lines.filter((line) => /^#{1,4}\s/.test(line)).join(" ");
    const opening = wordsOf(lines.join(" ")).slice(0, 80).join(" ");

    return `${page.title} ${page.description} ${headings} ${page.url.split("/").join(" ")} ${opening}`;
}

const pages = new Map<string, Page>();

for (const [id, prefix] of readCollections()) {
    for (const page of pagesFor(id, prefix)) {
        const lines = body(readFileSync(page.file, "utf8"));
        pages.set(page.url.replace(SITE, ""), {
            url: page.url.replace(SITE, ""),
            file: relative(CONTENT_DIR, page.file),
            title: page.title,
            about: aboutPage(page, lines),
            substantial: SUBSTANCE.test(readFileSync(page.file, "utf8")),
            words: wordsIn(lines),
            links: linksIn(lines),
        });
    }
}

const normalise = (href: string) =>
    href
        .replace(/^https:\/\/surrealdb\.com(?=\/docs)/, "")
        .split(/[#?]/)[0]
        .replace(/\/$/, "");

const significant = (text: string) =>
    new Set(
        text
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter(
                (word) => word.length > 3 && !["surrealdb", "with", "your", "docs"].includes(word),
            ),
    );

/** Where a pass-through page sends the reader: links that leave it. */
function onward(page: Page): Link[] {
    const own = significant(page.title);

    return page.links.filter((link) => {
        if (link.href.startsWith("#")) return false;
        if (/^https?:\/\//.test(link.href) && !link.href.includes("surrealdb.com/docs"))
            return true;

        return [...significant(link.label)].some((word) => own.has(word));
    });
}

/** Words that say what a thing is called, lower-cased with a plural `s` removed. */
const STOP = new Set(
    "about after also and are can for from has have how into its more not one our out the this that then they use used using when with what will you your all any each other their there these those which while who why".split(
        " ",
    ),
);
const GENERIC =
    /^(here|this|that|link|page|docs?|documentation|more|read|see|learn|guide|overview|next|previous|back|home|click|below|above|it|them)$/;

function tokens(text: string): Set<string> {
    return new Set(
        text
            .toLowerCase()
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .split(/[^a-z0-9]+/)
            .filter((word) => word.length > 2 && !STOP.has(word) && !GENERIC.test(word))
            .map((word) => word.replace(/(ies|es|s)$/, (end) => (end === "ies" ? "y" : ""))),
    );
}

const incoming = new Map<string, { from: Page; link: Link }[]>();

for (const page of pages.values()) {
    for (const link of page.links) {
        const target = normalise(link.href);
        if (!pages.has(target) || target === page.url) continue;
        incoming.set(target, [...(incoming.get(target) ?? []), { from: page, link }]);
    }
}

if (wording) {
    interface Mismatch {
        target: Page;
        source: Page;
        link: Link;
        said: string;
        score: number;
    }
    const mismatches: Mismatch[] = [];

    for (const source of pages.values()) {
        for (const link of source.links) {
            const target = pages.get(normalise(link.href));
            if (!target || target === source) continue;

            const known = tokens(target.about);

            // A label is a claim about the target; a card's description is another.
            for (const said of [link.label, link.claim].filter((text): text is string => !!text)) {
                const words = tokens(said);
                if (words.size < (said === link.claim ? 5 : 1)) continue;

                const shared = [...words].filter((word) => known.has(word)).length;
                const score = shared / words.size;
                if (said === link.claim ? score < 0.2 : shared === 0) {
                    mismatches.push({ target, source, link, said, score });
                }
            }
        }
    }

    mismatches.sort((a, b) => a.score - b.score);
    for (const { target, source, link, said, score } of mismatches) {
        console.log(
            `\n${source.file}:${link.line}\n  says:   "${said}" (${Math.round(score * 100)}% shared)\n  lands:  ${target.title}  ${target.url}`,
        );
    }
    console.log(
        `\n[link-audit] ${mismatches.length} claims that share no wording with their target`,
    );
    process.exit(0);
}

const found = [...pages.values()]
    .filter((page) => page.words <= wordLimit && (showAll || !page.substantial))
    .map((page) => ({ page, onward: onward(page), from: incoming.get(page.url) ?? [] }))
    .filter((item) => item.from.length > 0 && (showAll || item.onward.length > 0))
    .sort((a, b) => b.from.length - a.from.length);

for (const { page, onward: next, from } of found) {
    console.log(`\n${page.url}  (${page.words} words, ${page.file})`);

    for (const link of next.slice(0, 3))
        console.log(`  goes on to: "${link.label}" -> ${link.href}`);

    for (const { from: source, link } of from.slice(0, 6)) {
        console.log(`  reached by: "${link.label}" in ${source.file}:${link.line}`);
    }

    if (from.length > 6) console.log(`  ... and ${from.length - 6} more`);
}

console.log(`\n[link-audit] ${found.length} pass-through candidates of ${pages.size} pages`);
