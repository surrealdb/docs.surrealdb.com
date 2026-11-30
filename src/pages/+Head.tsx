// https://vike.dev/Head

import "~/assets/styles/layers.scss";
import "@mantine/core/styles.layer.css";
import "@mantine/spotlight/styles.layer.css";
import "@surrealdb/ui/styles.css";
import "@surrealdb/ui/fonts.css";
import "~/assets/styles/global.scss";
import "~/assets/styles/override.scss";

import { ColorSchemeScript } from "@mantine/core";
import { usePageContext } from "vike-react/usePageContext";
import FavIcon from "~/assets/img/favicon.svg";
import { LLMS_TXT_URL } from "~/utils/agent-markdown";
import type { PageData } from "~/utils/data";
import {
    BASE_URL,
    buildBreadcrumbJsonLd,
    buildCanonicalUrl,
    buildTechArticleJsonLd,
    SITE_NAME,
} from "~/utils/meta";

const DEFAULT_OG_IMAGE = `${BASE_URL}/thumbnail.jpg`;

export function Head() {
    const pageContext = usePageContext();
    const { urlPathname } = pageContext;
    const canonicalUrl = buildCanonicalUrl(urlPathname);
    const isLabs = urlPathname === "/labs";

    // The docs root has no path segment to suffix, so its markdown lives at
    // `/docs/index.md` - matching how the apex site addresses its homepage.
    const markdownUrl = `${canonicalUrl.replace(/\/$/, "")}${
        urlPathname === "/" ? "/index.md" : ".md"
    }`;

    const data = pageContext.data as PageData | undefined;
    const breadcrumbJsonLd = buildBreadcrumbJsonLd(data?.breadcrumbItems ?? []);

    // Documentation pages only: Labs and the error page carry no page title.
    const articleJsonLd = data?.title
        ? buildTechArticleJsonLd({
              headline: data.title,
              description: data.description,
              url: canonicalUrl,
              dateModified: data.lastModified,
          })
        : null;

    return (
        <>
            <link
                rel="icon"
                href={FavIcon}
            />
            <ColorSchemeScript defaultColorScheme="dark" />
            <meta
                name="robots"
                content="index, follow"
            />
            {isLabs && (
                <link
                    rel="alternate"
                    type="application/rss+xml"
                    href="/docs/labs/feed.xml"
                    title="SurrealDB Labs"
                />
            )}
            <link
                rel="canonical"
                href={canonicalUrl}
            />
            {/* How an agent holding the HTML discovers the markdown rendering of
                this page. The same document is also served on this URL to a
                request sending `Accept: text/markdown` - see src/pages/+server.ts. */}
            <link
                rel="alternate"
                type="text/markdown"
                href={markdownUrl}
                title="Markdown version of this page"
            />
            {/* The curated index of every page, in the llms.txt convention.
                `describedby` is the relation the llms.txt v2 specification
                names for this; `llms-txt` beside it is unregistered but is what
                most readiness tooling matches on. Both are also sent as a
                `Link` header from src/pages/+server.ts, which reaches the
                markdown responses this tag cannot. */}
            <link
                rel="describedby"
                href={LLMS_TXT_URL}
                title="SurrealDB documentation index for LLMs"
            />
            <link
                rel="llms-txt"
                href={LLMS_TXT_URL}
            />
            <meta
                property="og:url"
                content={canonicalUrl}
            />
            {/* The same site name every other surrealdb.com page declares, since
                the docs are a part of that site rather than a site of their own. */}
            <meta
                property="og:site_name"
                content={SITE_NAME}
            />
            <meta
                property="og:type"
                content="article"
            />
            {data?.lastModified && (
                <meta
                    property="article:modified_time"
                    content={data.lastModified}
                />
            )}
            <meta
                property="og:image"
                content={DEFAULT_OG_IMAGE}
            />
            <meta
                name="twitter:card"
                content="summary_large_image"
            />
            <meta
                name="twitter:site"
                content="@surrealdb"
            />
            <script
                src="/analytics.js"
                defer
            />
            {articleJsonLd && (
                <script
                    type="application/ld+json"
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires inline script content
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(articleJsonLd),
                    }}
                />
            )}
            {breadcrumbJsonLd && (
                <script
                    type="application/ld+json"
                    // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires inline script content
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(breadcrumbJsonLd),
                    }}
                />
            )}
        </>
    );
}
