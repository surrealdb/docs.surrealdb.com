/**
 * A short fingerprint of what a reader reads on a page, which the reading
 * tracker compares with the one it stored to tell whether the page changed
 * since the reader's last visit.
 *
 * The page source is normalised first, so changes a reader cannot see do not
 * count: the language-test config comments, everything after the language on
 * a code fence's opening line (flags such as `notest`, and titles), the
 * targets of markdown links (their text stays), and whitespace. Large sweeps
 * that only move pages or reformat examples touch hundreds of files at once,
 * and counting them would mark most pages as updated after every such sweep.
 */
export function contentHash(source: string): string {
    const text = source
        .replace(/\/\*\*\s*\[test\][\s\S]*?\*\//g, "")
        .replace(/^(\s*```+[\w+#.-]*).*$/gm, "$1")
        .replace(/\]\((?:[a-z]+:|[/#.~])[^)]*\)/gi, "]")
        .replace(/\s+/g, " ")
        .trim();

    // FNV-1a, 32 bits: a fingerprint, not a security measure.
    let hash = 0x811c9dc5;

    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }

    return (hash >>> 0).toString(16).padStart(8, "0");
}
