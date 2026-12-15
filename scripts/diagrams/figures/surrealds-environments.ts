// SurrealDS environment figures for operate/enterprise/product/surrealds/production-deployment.

import { arrow, type Figure, MONO, markers, rect, svg, type Theme, text } from "../lib";
import type { Verified } from "../provenance";

export const verified: Verified = {
    against:
        "the page's own example and the SurrealDS operator on enterprise main (operator 0.1.0, chart 0.10.5): an operator per namespace with watchAllNamespaces false, or one per cluster with watchAllNamespaces true, the node ServiceAccount surrealdb-sa annotated with the IAM role, spec.shale.s3 bucket per group",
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

// One environment's namespace in a cluster, holding its own operator and group, with the
// AWS resources of the group below the cluster
const environment = (
    s: string[],
    t: Theme,
    x: number,
    w: number,
    name: string,
    bucket: string,
    role: string,
) => {
    dashed(s, t, x, 330, w, 640);
    label(s, t, x + 20, 374, `Namespace ${name}`);
    box(s, t, x + 40, 400, w - 80, 120, "SurrealDB operator", ["watchAllNamespaces: false"]);
    box(
        s,
        t,
        x + 40,
        610,
        w - 80,
        170,
        "SurrealDS surrealds",
        ["3 nodes, own spec.image", "StatefulSet, volumes, Services"],
        { active: true },
    );
    box(s, t, x + 40, 820, w - 80, 120, "ServiceAccount surrealdb-sa", [
        "annotated with the IAM role",
    ]);

    // The operator manages the group in its own namespace
    s.push(arrow(x + w / 2, 520, x + w / 2, 602, t.line, 3, "8 8"));
    s.push(text(x + w / 2 + 16, 570, "manages", { size: 22, fill: t.muted, anchor: "start" }));

    // The nodes reach their own bucket through their own role
    const half = (w - 40) / 2;
    box(s, t, x, 1080, half, 180, "IAM role", [role], { mono: true });
    box(s, t, x + half + 40, 1080, half, 180, "S3 bucket", [bucket, "own KMS key"]);
    s.push(arrow(x + half / 2, 940, x + half / 2, 1072, t.accent, 4));
    s.push(arrow(x + half, 1170, x + half + 32, 1170, t.accent, 4));
};

// Two clusters in two accounts, an operator, a group and a bucket for each environment
const layout: Figure = {
    name: "surrealds-environments-layout",
    width: 2400,
    height: 1380,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];
        s.push(
            text(
                80,
                76,
                "Each environment runs its own operator and group, with its own role and bucket",
                {
                    size: 36,
                    fill: t.text,
                    weight: 700,
                    anchor: "start",
                },
            ),
        );

        // The non-production account and cluster
        s.push(rect(80, 130, 1460, 1190, { fill: t.panel, r: 24 }));
        label(s, t, 120, 182, "Non-production AWS account");
        dashed(s, t, 120, 230, 1380, 780);
        label(s, t, 150, 290, "EKS cluster");
        environment(s, t, 160, 620, "dev", "<dev-bucket>", "surrealds-dev");
        environment(s, t, 840, 620, "staging", "<staging-bucket>", "surrealds-staging");

        // The production account and cluster
        s.push(rect(1620, 130, 700, 1190, { fill: t.panel, r: 24 }));
        label(s, t, 1660, 182, "Production AWS account");
        dashed(s, t, 1660, 230, 620, 780);
        label(s, t, 1690, 290, "EKS cluster");
        environment(s, t, 1700, 540, "prod", "<prod-bucket>", "surrealds-prod");

        return svg(layout, t, s.join(""));
    },
};

// A namespace label inside a dashed namespace box
const nsLabel = (s: string[], t: Theme, x: number, y: number, name: string) =>
    s.push(text(x, y, name, { size: 24, fill: t.text, weight: 700, anchor: "start" }));

// A bucket below a group, with the arrow from the group to it
const bucketBelow = (s: string[], t: Theme, x: number, w: number, from: number, name: string) => {
    box(s, t, x, 760, w, 130, "S3 bucket", [name], { mono: name.startsWith("<") });
    s.push(arrow(x + w / 2, from, x + w / 2, 752, t.accent, 4));
};

// The three ways to hold several environments in one cluster, side by side
const choice: Figure = {
    name: "surrealds-environments-choice",
    width: 2400,
    height: 1000,
    draw(t: Theme) {
        const s: string[] = [markers([t.accent, t.line])];
        s.push(
            text(80, 76, "Three ways to run dev and staging in one cluster", {
                size: 36,
                fill: t.text,
                weight: 700,
                anchor: "start",
            }),
        );

        // A. An operator in each environment's namespace
        let px = 80;
        s.push(rect(px, 130, 700, 820, { fill: t.panel, r: 24 }));
        label(s, t, px + 40, 182, "A. An operator per environment", "recommended");
        ["dev", "staging"].forEach((name, i) => {
            const x = px + 30 + i * 330;
            dashed(s, t, x, 260, 310, 420);
            nsLabel(s, t, x + 20, 300, `Namespace ${name}`);
            box(s, t, x + 20, 330, 270, 110, "Operator", ["this namespace"]);
            box(s, t, x + 20, 490, 270, 150, "SurrealDS", ["own nodes", "own version"], {
                active: true,
            });
            s.push(arrow(x + 155, 440, x + 155, 482, t.line, 3, "8 8"));
            bucketBelow(s, t, x + 20, 270, 640, `<${name}-bucket>`);
        });

        // B. One operator for every namespace of the cluster
        px = 850;
        s.push(rect(px, 130, 700, 820, { fill: t.panel, r: 24 }));
        label(
            s,
            t,
            px + 40,
            182,
            "B. One operator for the cluster",
            "one operator version for both",
        );
        box(s, t, px + 30, 250, 640, 110, "Operator", [
            "surrealdb-operator-system, all namespaces",
        ]);
        ["dev", "staging"].forEach((name, i) => {
            const x = px + 30 + i * 330;
            dashed(s, t, x, 400, 310, 280);
            nsLabel(s, t, x + 20, 440, `Namespace ${name}`);
            box(s, t, x + 20, 490, 270, 150, "SurrealDS", ["own nodes", "own version"], {
                active: true,
            });
            s.push(arrow(x + 270, 360, x + 270, 482, t.line, 3, "8 8"));
            bucketBelow(s, t, x + 20, 270, 640, `<${name}-bucket>`);
        });

        // C. One group shared by the environments
        px = 1620;
        s.push(rect(px, 130, 700, 820, { fill: t.panel, r: 24 }));
        label(s, t, px + 40, 182, "C. One shared group", "fewest nodes, one version for both");
        dashed(s, t, px + 30, 260, 640, 420);
        nsLabel(s, t, px + 50, 300, "Namespace surrealds");
        box(s, t, px + 70, 320, 560, 90, "Operator", ["this namespace"]);
        s.push(rect(px + 70, 450, 560, 210, { fill: t.accentBg, stroke: t.accent, r: 16 }));
        s.push(text(px + 350, 490, "SurrealDS", { size: 26, fill: t.text, weight: 700 }));
        ["dev", "staging"].forEach((name, i) => {
            box(s, t, px + 95 + i * 265, 515, 245, 120, "SurrealQL", [`namespace ${name}`]);
        });
        s.push(arrow(px + 350, 410, px + 350, 442, t.line, 3, "8 8"));
        bucketBelow(s, t, px + 215, 270, 660, "shared by both");

        return svg(choice, t, s.join(""));
    },
};

export default [layout, choice];
