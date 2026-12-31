import type { SitemapUrlsConfig } from "vike-sitemap-generator";
import { collectionSitemapUrls } from "~/utils/sitemap";

export default (() =>
    collectionSitemapUrls(
        "operate/access-and-scaling",
        "/operate/access-and-scaling",
    )) satisfies SitemapUrlsConfig;
