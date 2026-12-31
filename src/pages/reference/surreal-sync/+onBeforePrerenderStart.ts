import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("reference/surreal-sync").map((entry) =>
        entry.slug === "" ? "/reference/surreal-sync" : `/reference/surreal-sync/${entry.slug}`,
    );
}
