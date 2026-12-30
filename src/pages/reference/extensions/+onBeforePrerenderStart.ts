import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("reference/extensions").map((entry) =>
        entry.slug === "" ? "/reference/extensions" : `/reference/extensions/${entry.slug}`,
    );
}
