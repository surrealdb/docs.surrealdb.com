import type { SitemapUrlsConfig } from "vike-sitemap-generator";
import { collectionSitemapUrls } from "~/utils/sitemap";

export default (() =>
    collectionSitemapUrls(
        "operate/backups-and-upgrades",
        "/operate/backups-and-upgrades",
    )) satisfies SitemapUrlsConfig;
