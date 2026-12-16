// Storage and operations figures: the SurrealKV write and read paths, SurrealMX
// durability, Cloud backups and permissions, capability precedence, the RocksDB
// conversion, the audit log pipeline, the CLI credential lock, background
// removal, MCP transports, tenancy levels, the instance lifecycle and the
// addresses a React Native app connects to. Each one was checked against the
// source it draws (SurrealKV, SurrealMX, surrealdb, enterprise, cloud-api and
// the cloud CLI) or run on a SurrealDB 4.0 server.

import { circle, type Figure, line, MONO, markers, rect, svg, type Theme, text } from "../lib";
import type { Verified } from "../provenance";

export const verified: Verified = {
    against:
        "SurrealDB 4.0.0-beta.1, and surrealkv, surrealmx, cloud-api and enterprise origin/main",
    on: "2026-11-02",
};

type Kind = "plain" | "accent" | "bad" | "good" | "muted" | "panel";

const fillOf = (t: Theme, k: Kind) =>
    k === "accent"
        ? t.accentBg
        : k === "bad"
          ? t.redBg
          : k === "good"
            ? t.greenBg
            : k === "muted" || k === "panel"
              ? t.panel
              : t.card;

const strokeOf = (t: Theme, k: Kind) =>
    k === "accent" ? t.accent : k === "bad" ? t.red : k === "good" ? t.green : undefined;

// A box with a bold title and an optional muted line under it, both centred
function _box(
    s: string[],
    t: Theme,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    o: {
        sub?: string;
        sub2?: string;
        kind?: Kind;
        mono?: boolean;
        size?: number;
        dash?: string;
    } = {},
) {
    const { sub, sub2, kind = "plain", mono = false, size = 28, dash } = o;
    s.push(rect(x, y, w, h, { fill: fillOf(t, kind), stroke: strokeOf(t, kind), r: 14, dash }));
    const lines = 1 + (sub ? 1 : 0) + (sub2 ? 1 : 0);
    const block = size + (lines - 1) * 34;
    let ty = y + h / 2 - block / 2 + size * 0.8;
    s.push(
        text(x + w / 2, ty, title, {
            size,
            fill: kind === "muted" ? t.muted : t.text,
            weight: 700,
            font: mono ? MONO : undefined,
        }),
    );
    for (const l of [sub, sub2]) {
        if (!l) continue;
        ty += 34;
        s.push(text(x + w / 2, ty, l, { size: 22, fill: t.muted }));
    }
}

// A numbered circle
function _badge(s: string[], t: Theme, x: number, y: number, n: string, colour: string) {
    s.push(circle(x, y, 22, colour));
    s.push(text(x, y + 9, n, { size: 26, fill: t.bg, weight: 800 }));
}

// Left-aligned text
function say(
    s: string[],
    t: Theme,
    x: number,
    y: number,
    str: string,
    o: {
        size?: number;
        colour?: string;
        weight?: number;
        mono?: boolean;
        anchor?: "start" | "middle" | "end";
        halo?: boolean;
    } = {},
) {
    s.push(
        text(x, y, str, {
            size: o.size ?? 26,
            fill: o.colour ?? t.text,
            weight: o.weight ?? 500,
            anchor: o.anchor ?? "start",
            font: o.mono ? MONO : undefined,
            halo: o.halo ? t.bg : undefined,
        }),
    );
}

// ---------------------------------------------------------------------------
// 1. SurrealKV: the write path, compaction, and a point lookup
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 2. SurrealMX: which commits each durability setting loses in a crash
// ---------------------------------------------------------------------------

// Ten commits before the crash. `lost` counts the newest commits lost; the
// marks are where a snapshot was taken or the log was last synced.
type Loss = { lost: number; note: string };
type MxRow = {
    label: string;
    params: string;
    proc: Loss;
    sys: Loss;
    perf: string;
    mark?: { at: number; label: string };
};

const _MX_ROWS: MxRow[] = [
    {
        label: "No persistence",
        params: "mem://",
        proc: { lost: 10, note: "everything" },
        sys: { lost: 10, note: "everything" },
        perf: "fastest",
    },
    {
        label: "Snapshot only",
        params: "snapshot=60s",
        proc: { lost: 4, note: "since the last snapshot" },
        sys: { lost: 4, note: "since the last snapshot" },
        perf: "fastest",
        mark: { at: 6, label: "snapshot" },
    },
    {
        label: "Async AOL, sync=never",
        params: "aol=async",
        proc: { lost: 2, note: "still queued" },
        sys: { lost: 5, note: "queued, and in OS buffers" },
        perf: "very fast",
    },
    {
        label: "Async AOL, sync=5s",
        params: "aol=async&sync=5s",
        proc: { lost: 2, note: "still queued" },
        sys: { lost: 4, note: "since the last fsync" },
        perf: "very fast",
        mark: { at: 6, label: "fsync" },
    },
    {
        label: "Async AOL, sync=every",
        params: "aol=async&sync=every",
        proc: { lost: 2, note: "still queued" },
        sys: { lost: 2, note: "still queued" },
        perf: "very fast",
    },
    {
        label: "Sync AOL, sync=never",
        params: "aol=sync",
        proc: { lost: 0, note: "nothing" },
        sys: { lost: 3, note: "in OS buffers" },
        perf: "fast",
    },
    {
        label: "Sync AOL, sync=5s",
        params: "aol=sync&sync=5s",
        proc: { lost: 0, note: "nothing" },
        sys: { lost: 2, note: "since the last fsync" },
        perf: "fast",
        mark: { at: 8, label: "fsync" },
    },
    {
        label: "Sync AOL, sync=every",
        params: "aol=sync&sync=every",
        proc: { lost: 0, note: "nothing" },
        sys: { lost: 0, note: "nothing" },
        perf: "slow",
    },
];

// ---------------------------------------------------------------------------
// 3. Backups: tiered retention, and a restore into a new instance
// ---------------------------------------------------------------------------

const _DAYMS = 86_400_000;
// ---------------------------------------------------------------------------
// 4. Account structure: two layers of permissions that do not cross
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 5. Capabilities: which functions each set of flags allows, run on 4.0
// ---------------------------------------------------------------------------

const _CAP_FUNCS = ["string::len", "math::abs", "crypto::sha256", "crypto::md5"];
const _CAP_ROWS: { flags: string; ok: boolean[]; why: string }[] = [
    { flags: "(no flags)", ok: [true, true, true, true], why: "functions are allowed by default" },
    {
        flags: "--allow-all --deny-funcs crypto",
        ok: [true, true, false, false],
        why: "specific deny beats global allow",
    },
    {
        flags: "--deny-funcs --allow-funcs string::len",
        ok: [true, false, false, false],
        why: "specific allow beats general deny",
    },
    {
        flags: "--deny-all --allow-funcs crypto::md5",
        ok: [false, false, false, true],
        why: "specific allow beats global deny",
    },
    {
        flags: "--allow-funcs crypto --deny-funcs crypto::md5",
        ok: [false, false, true, false],
        why: "both specific: deny wins",
    },
    {
        flags: "--deny-funcs crypto --allow-funcs crypto::md5",
        ok: [false, false, false, false],
        why: "both specific: deny wins",
    },
];

// ---------------------------------------------------------------------------
// 6. Converting a RocksDB directory to SurrealKV when it is first opened
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 7. The Enterprise audit log pipeline and where each self-metric counts
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 8. surreal cloud: two processes refreshing a rotating refresh token
// ---------------------------------------------------------------------------

function step(
    s: string[],
    t: Theme,
    x: number,
    y: number,
    w: number,
    label: string,
    kind: Kind = "plain",
) {
    s.push(rect(x, y - 34, w, 68, { fill: fillOf(t, kind), stroke: strokeOf(t, kind), r: 12 }));
    say(s, t, x + w / 2, y + 9, label, { size: 22, weight: 600, anchor: "middle" });
}

const cliRefresh: Figure = {
    name: "ops-cli-refresh-lock",
    width: 2400,
    height: 900,
    draw(t: Theme) {
        const s: string[] = [markers([t.line])];
        const lanes = (y0: number, title: string) => {
            say(s, t, 60, y0, title, { size: 32, weight: 700 });
            for (const [k, name] of ["process A", "process B"].entries()) {
                const y = y0 + 100 + k * 120;
                say(s, t, 300, y + 9, name, { size: 26, weight: 700, anchor: "end" });
                s.push(line(330, y, 2340, y, t.grid, 3));
            }
            return [y0 + 100, y0 + 220];
        };
        // Without the lock
        let [a, b] = lanes(70, "Without a lock");
        step(s, t, 360, a, 300, "read refresh token R1");
        step(s, t, 420, b, 300, "read refresh token R1");
        step(s, t, 720, a, 380, "refresh with R1: gets R2");
        step(s, t, 1140, a, 260, "write R2", "good");
        step(s, t, 1200, b, 420, "refresh with R1, already used", "bad");
        step(s, t, 1680, b, 640, "the identity provider may revoke the whole family", "bad");
        say(
            s,
            t,
            360,
            b + 90,
            "That signs out both processes, and every other session that uses the same token family.",
            { size: 24, colour: t.red, weight: 600 },
        );
        // With the lock
        [a, b] = lanes(530, "With the lock on credentials.lock");
        step(s, t, 360, a, 200, "take lock", "accent");
        step(s, t, 580, a, 260, "re-read: R1");
        step(s, t, 860, a, 380, "refresh with R1: gets R2");
        step(s, t, 1260, a, 340, "write temp file, rename", "good");
        step(s, t, 1620, a, 200, "release", "accent");
        s.push(rect(420, b - 34, 1380, 68, { fill: t.panel, r: 12, stroke: t.line, dash: "10 8" }));
        say(s, t, 1110, b + 9, "waits for the lock, up to 30 seconds", {
            size: 22,
            colour: t.muted,
            anchor: "middle",
        });
        step(s, t, 1840, b, 200, "take lock", "accent");
        step(s, t, 2060, b, 270, "re-read: R2, fresh", "good");
        say(
            s,
            t,
            360,
            b + 90,
            "B finds A's refresh already done and has nothing to send. A process that only reads takes no lock: the rename means it sees a whole file, old or new.",
            {
                size: 24,
                colour: t.muted,
            },
        );
        return svg(cliRefresh, t, s.join(""));
    },
};

// ---------------------------------------------------------------------------
// 9. 2.7.0: a removed database deleted in the background, run by run
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 10. MCP: stdio with an embedded datastore, or HTTP to /mcp on a server
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 11. Namespaces and databases: what lives at each level, and three layouts
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 12. Cloud instance lifecycle
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 13. React Native and Expo: the address each device uses to reach the server
// ---------------------------------------------------------------------------

export default [cliRefresh];
