import { getCollection } from "vike-content-collection";

export default function onBeforeRenderStart() {
    return getCollection("learn/examples").map((entry) =>
        entry.slug === "" ? "/learn/examples" : `/learn/examples/${entry.slug}`,
    );
}
