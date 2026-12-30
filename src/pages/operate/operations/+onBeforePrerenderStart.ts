import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("operate/operations").map((entry) =>
        entry.slug === "" ? "/operate/operations" : `/operate/operations/${entry.slug}`,
    );
}
