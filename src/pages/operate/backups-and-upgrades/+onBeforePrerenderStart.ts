import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("operate/backups-and-upgrades").map((entry) =>
        entry.slug === ""
            ? "/operate/backups-and-upgrades"
            : `/operate/backups-and-upgrades/${entry.slug}`,
    );
}
