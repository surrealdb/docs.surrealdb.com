import type { SitemapUrlsConfig } from "vike-sitemap-generator";
import { collectionSitemapUrls } from "~/utils/sitemap";

export default (() =>
    collectionSitemapUrls(
        "reference/surreal-sync",
        "/reference/surreal-sync",
    )) satisfies SitemapUrlsConfig;
