import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("operate/access-and-scaling").map((entry) =>
        entry.slug === ""
            ? "/operate/access-and-scaling"
            : `/operate/access-and-scaling/${entry.slug}`,
    );
}
