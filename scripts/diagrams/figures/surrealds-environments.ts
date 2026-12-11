// SurrealDS environment figures for operate/enterprise/product/surrealds/production-deployment.

import { arrow, type Figure, MONO, markers, rect, svg, type Theme, text } from "../lib";
import type { Verified } from "../provenance";

export const verified: Verified = {
    against:
        "the page's own example and the SurrealDS operator on enterprise main (operator 0.1.0, chart 0.10.5): one operator per cluster with watchAllNamespaces, the node ServiceAccount surrealdb-sa annotated with the IAM role, spec.shale.s3 bucket per group",
    on: "2026-12-11",
};

const label = (s: string[], t: Theme, x: number, y: number, title: string, sub?: string) => {
    s.push(text(x, y, title, { size: 28, fill: t.text, weight: 700, anchor: "start" }));
    if (sub) s.push(text(x, y + 38, sub, { size: 22, fill: t.muted, anchor: "start" }));
};

// A box with a bold title and muted lines under it, centred horizontally
const box = (
    s: string[],
    t: Theme,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    lines: string[],
    o: { active?: boolean; mono?: boolean } = {},
) => {
    s.push(
        rect(x, y, w, h, {
            fill: o.active ? t.accentBg : t.card,
            stroke: o.active ? t.accent : undefined,
            r: 16,
        }),
    );
    const top = y + h / 2 - (lines.length * 34) / 2 + 4;
    s.push(text(x + w / 2, top, title, { size: 26, fill: t.text, weight: 700 }));
    lines.forEach((l, i) => {
        s.push(
            text(x + w / 2, top + 38 + i * 34, l, {
                size: 22,
                fill: t.muted,
                font: o.mono ? MONO : undefined,
            }),
        );
    });
};

const dashed = (s: string[], t: Theme, x: number, y: number, w: number, h: number) =>
    s.push(rect(x, y, w, h, { fill: "none", stroke: t.line, dash: "12 10", r: 20 }));

// One environment's namespace in a cluster, with the AWS resources of its group below the cluster
const environment = (
    s: string[],
    t: Theme,
    x: number,
    w: number,
    name: string,
    bucket: string,
    role: string,
) => {
    dashed(s, t, x, 540, w, 430);
    label(s, t, x + 20, 584, `Namespace ${name}`);
    box(
        s,
        t,
        x + 40,
        610,
        w - 80,
        170,
        "SurrealDS surrealds",
        ["3 nodes, own spec.image", "StatefulSet, volumes, Services"],
        {
            active: true,
        },
    );
    box(s, t, x + 40, 820, w - 80, 120, "ServiceAccount surrealdb-sa", [
        "annotated with the IAM role",
    ]);

    // The operator manages the group
    s.push(arrow(x + w / 2, 474, x + w / 2, 602, t.line, 3, "8 8"));
    s.push(text(x + w / 2 + 16, 520, "manages", { size: 22, fill: t.muted, anchor: "start" }));

    // The nodes reach their own bucket through their own role
    const half = (w - 40) / 2;
    box(s, t, x, 1080, half, 180, "IAM role", [role], { mono: true });
    box(s, t, x + half + 40, 1080, half, 180, "S3 bucket", [bucket, "own KMS key"], {
        mono: false,
    });
    s.push(arrow(x + half / 2, 940, x + half / 2, 1072, t.accent, 4));
    s.push(arrow(x + half, 1170, x + half + 32, 1170, t.accent, 4));
};

// Two clusters in two accounts, a group and a bucket for each environment
const layout: Figure = {
    name: "surrealds-environments-layout",
    width: 2400,
    height: 1380,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];
        s.push(
            text(80, 76, "Each environment runs its own group, with its own role and bucket", {
                size: 36,
                fill: t.text,
                weight: 700,
                anchor: "start",
            }),
        );

        // The non-production account and cluster
        s.push(rect(80, 130, 1460, 1190, { fill: t.panel, r: 24 }));
        label(s, t, 120, 182, "Non-production AWS account");
        dashed(s, t, 120, 230, 1380, 780);
        label(s, t, 150, 276, "EKS cluster");
        box(s, t, 160, 334, 1300, 140, "Namespace surrealdb-operator-system", [
            "SurrealDB operator chart, watchAllNamespaces: true",
        ]);
        environment(s, t, 160, 620, "dev", "<dev-bucket>", "surrealds-dev");
        environment(s, t, 840, 620, "staging", "<staging-bucket>", "surrealds-staging");

        // The production account and cluster
        s.push(rect(1620, 130, 700, 1190, { fill: t.panel, r: 24 }));
        label(s, t, 1660, 182, "Production AWS account");
        dashed(s, t, 1660, 230, 620, 780);
        label(s, t, 1690, 276, "EKS cluster");
        box(s, t, 1700, 334, 540, 140, "surrealdb-operator-system", ["SurrealDB operator chart"]);
        environment(s, t, 1700, 540, "prod", "<prod-bucket>", "surrealds-prod");

        return svg(layout, t, s.join(""));
    },
};

// The two ways to hold several environments, side by side
const choice: Figure = {
    name: "surrealds-environments-choice",
    width: 2400,
    height: 920,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];
        s.push(
            text(80, 76, "A group for each environment, or one group that the environments share", {
                size: 36,
                fill: t.text,
                weight: 700,
                anchor: "start",
            }),
        );

        // A group for each environment
        s.push(rect(80, 130, 1100, 740, { fill: t.panel, r: 24 }));
        label(s, t, 120, 182, "A group for each environment", "recommended");
        ["dev", "staging"].forEach((name, i) => {
            const x = 120 + i * 540;
            dashed(s, t, x, 250, 480, 320);
            label(s, t, x + 20, 294, `Namespace ${name}`);
            box(
                s,
                t,
                x + 40,
                330,
                400,
                200,
                "SurrealDS",
                ["own nodes", "own SurrealDB version", "own IAM role"],
                {
                    active: true,
                },
            );
            box(s, t, x + 40, 660, 400, 170, "S3 bucket", [`<${name}-bucket>`], { mono: true });
            s.push(arrow(x + 240, 530, x + 240, 652, t.accent, 4));
        });

        // One shared group
        s.push(rect(1260, 130, 1060, 740, { fill: t.panel, r: 24 }));
        label(s, t, 1300, 182, "One shared group", "fewer nodes, one version for both");
        dashed(s, t, 1300, 250, 980, 320);
        label(s, t, 1320, 294, "Namespace surrealds");
        s.push(rect(1340, 320, 900, 220, { fill: t.accentBg, stroke: t.accent, r: 16 }));
        s.push(text(1790, 362, "SurrealDS", { size: 26, fill: t.text, weight: 700 }));
        ["dev", "staging"].forEach((name, i) => {
            box(s, t, 1380 + i * 440, 390, 380, 120, "SurrealQL namespace", [name], { mono: true });
        });
        box(s, t, 1590, 660, 400, 170, "S3 bucket", ["shared by both"]);
        s.push(arrow(1790, 540, 1790, 652, t.accent, 4));

        return svg(choice, t, s.join(""));
    },
};

export default [layout, choice];
