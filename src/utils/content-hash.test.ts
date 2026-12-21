import { expect, test } from "bun:test";
import { contentHash } from "./content-hash";

test("ignores what a reader cannot see", () => {
    const page =
        "See [the guide](/docs/a).\n\n```surql\n/**[test]\nerror = false\n*/\nRETURN 1;\n```";
    const moved =
        "See  [the guide](/docs/b).\n```surql notest\n/**[test]\nvalue = 1\n*/\nRETURN 1;\n```\n";

    expect(contentHash(moved)).toBe(contentHash(page));
});

test("changes when the text changes", () => {
    expect(contentHash("RETURN 1;")).not.toBe(contentHash("RETURN 2;"));
    expect(contentHash("See [the guide](/a)")).not.toBe(contentHash("See [a guide](/a)"));
});
