/**
 * The reminder that CI gives for a snippet check that it does not run.
 *
 * The Go, Rust and PHP snippet checks need a toolchain that the rest of CI
 * does not have, so CI does not run them. When a change touches an example on
 * their pages, or the SDK release that they are pinned to, CI warns instead and
 * names the command to run locally. The warning reads only the git diff, so it
 * needs no toolchain, and it never fails.
 */

import { execFileSync } from "node:child_process";

export interface ReminderOptions {
    /** The language, as the page names it, such as `Go`. */
    label: string;
    /** The package script that runs the check, such as `check:go-snippets`. */
    command: string;
    /** The pages that hold a changed example. */
    pages: string[];
    /** The folder that pins the SDK release, relative to the repository root. */
    pin: string;
    /** The ref the change is compared with. */
    base: string;
    root: string;
}

function annotate(file: string, title: string, message: string): void {
    if (process.env.GITHUB_ACTIONS)
        console.log(`::warning file=${file},title=${title}::${message}`);

    console.log(`${file}: ${message}`);
}

/** Whether the pin of the SDK release changed against the base, and which file. */
function pinChange({ pin, base, root }: ReminderOptions): string | undefined {
    try {
        const git = (...args: string[]) =>
            execFileSync("git", args, {
                cwd: root,
                encoding: "utf8",
                stdio: ["ignore", "pipe", "ignore"],
            });
        const mergeBase = git("merge-base", base, "HEAD").trim();

        return git("diff", "--name-only", "--diff-filter=AMR", mergeBase, "--", pin)
            .split("\n")
            .find((line) => /(go\.mod|Cargo\.toml|composer\.json)$/.test(line));
    } catch {
        return undefined;
    }
}

export function remind(options: ReminderOptions): void {
    const { label, command, pages } = options;
    const changedPages = [...new Set(pages)];

    for (const page of changedPages) {
        annotate(
            page,
            `${label} examples`,
            `${label} examples changed on this page. Run \`bun run ${command}\` locally to check them against the SDK.`,
        );
    }

    const pin = pinChange(options);

    if (pin) {
        annotate(
            pin,
            `${label} SDK version`,
            `The ${label} SDK version that the examples are checked against changed. Run \`bun run ${command} --all\` locally to check every example against it.`,
        );
    }

    if (changedPages.length === 0 && !pin) {
        console.log(`[${command.replace("check:", "")}] no changed examples or SDK version`);
        return;
    }

    console.log(
        `[${command.replace("check:", "")}] ${changedPages.length} pages with changed examples${pin ? ", and a changed SDK version" : ""}: run \`bun run ${command}\` locally`,
    );
}
