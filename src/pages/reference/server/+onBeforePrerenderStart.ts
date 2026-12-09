import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("reference/server").map((entry) =>
        entry.slug === "" ? "/reference/server" : `/reference/server/${entry.slug}`,
    );
}
