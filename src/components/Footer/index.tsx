import { Anchor, Box, Group, Stack, Text } from "@mantine/core";
import {
    Eyebrow,
    Icon,
    iconBrandDev,
    iconBrandDiscord,
    iconBrandGitHub,
    iconBrandInstagram,
    iconBrandLinkedin,
    iconBrandMedium,
    iconBrandReddit,
    iconBrandStackOverflow,
    iconBrandX,
    iconBrandYouTube,
    iconComment,
} from "@surrealdb/ui";
import { SurrealDBLogo } from "~/components/Logo";
import { FooterLink } from "./link";
import classes from "./style.module.scss";

interface FooterColumn {
    heading: string;
    links: { label: string; href: string; cta?: string }[];
}

/**
 * Link columns, drawn from the apex site's footer and narrowed to what a
 * reader of the documentation is likely to want next. The apex footer runs to
 * six columns and sixty-odd links because it also serves people who have not
 * chosen a product yet; that job is already done by the time someone is here.
 *
 * Paths without a host are resolved against `surrealdb.com`, where the docs are
 * mounted under `/docs`, so an apex link such as `/blog` reaches the apex site.
 */
const COLUMNS: FooterColumn[] = [
    {
        heading: "Documentation",
        links: [
            // Every href here is a direct 200 - a footer that routes through
            // redirects (or, since missing pages became honest 404s, into one)
            // is how /docs/integrate/sdks shipped dead on every page. There is no
            // SDK overview page, so SDKs takes the JavaScript SDK, matching
            // the apex site's footer.
            { label: "Overview", href: "/docs" },
            { label: "Agent Memory", href: "/docs/agent-memory" },
            { label: "SurrealQL", href: "/docs/reference/query-language" },
            { label: "SDKs", href: "/docs/reference/javascript" },
            { label: "Cloud", href: "/docs/operate/instances" },
            { label: "Earth", href: "/docs/operate/instances/earth" },
            { label: "Labs", href: "/docs/labs" },
        ],
    },
    {
        heading: "Resources",
        links: [
            { label: "University", href: "/learn" },
            { label: "Blog", href: "/blog" },
            { label: "Case studies", href: "/casestudies" },
            { label: "Releases", href: "/releases" },
            { label: "Changelog", href: "/changelog" },
            { label: "Events and webinars", href: "/events" },
        ],
    },
    {
        heading: "Company",
        links: [
            { label: "Contact us", href: "/contact", cta: "docs_footer_contact" },
            { label: "Careers", href: "/careers" },
            { label: "Open source", href: "/opensource" },
            { label: "Brand assets", href: "/brand" },
            { label: "Status", href: "https://status.surrealdb.com" },
            {
                label: "Contributing",
                href: "https://github.com/surrealdb/docs.surrealdb.com/blob/main/README.md#contributing-to-the-documentation",
            },
        ],
    },
    {
        heading: "Legal",
        links: [
            { label: "Overview", href: "/legal" },
            { label: "Terms", href: "/legal/category/terms" },
            { label: "Privacy", href: "/legal/category/privacy" },
            { label: "Trust and security", href: "/legal/category/security" },
            { label: "Compliance", href: "/legal/category/compliance" },
            { label: "Licence FAQs", href: "/license" },
        ],
    },
];

/**
 * Community row, matching the apex site: icon-and-label chips rather than bare
 * glyphs, in the same order, so the two footers read as one index. The apex
 * footer does not have GitHub Discussions yet, so add it there as well to keep
 * the two footers the same.
 */
const COMMUNITY = [
    { label: "Discord", href: "https://discord.gg/surrealdb", icon: iconBrandDiscord },
    { label: "GitHub", href: "https://github.com/surrealdb", icon: iconBrandGitHub },
    {
        label: "GitHub Discussions",
        href: "https://github.com/orgs/surrealdb/discussions",
        icon: iconComment,
    },
    { label: "X", href: "https://x.com/surrealdb", icon: iconBrandX },
    { label: "YouTube", href: "https://www.youtube.com/@surrealdb", icon: iconBrandYouTube },
    {
        label: "LinkedIn",
        href: "https://www.linkedin.com/company/surrealdb",
        icon: iconBrandLinkedin,
    },
    { label: "Reddit", href: "https://www.reddit.com/r/surrealdb", icon: iconBrandReddit },
    { label: "Instagram", href: "https://www.instagram.com/surrealdb", icon: iconBrandInstagram },
    {
        label: "Stack Overflow",
        href: "https://stackoverflow.com/questions/tagged/surrealdb",
        icon: iconBrandStackOverflow,
    },
    { label: "Medium", href: "https://medium.com/surrealdb", icon: iconBrandMedium },
    { label: "Dev", href: "https://dev.to/surrealdb", icon: iconBrandDev },
];

/**
 * The foot of every page, in the content column under the page itself: the
 * brand and the community links, the link columns, and the copyright line. It
 * sits on the canvas below a hairline, so it reads as the end of the page
 * rather than as another panel, and the rail and "On this page" stay pinned
 * beside it.
 */
export function Footer() {
    return (
        <Box
            component="footer"
            role="contentinfo"
            className={classes.root}
            data-cta-section="footer"
        >
            <Box className={classes.top}>
                <Box className={classes.identity}>
                    <SurrealDBLogo className={classes.logo} />
                    <Text className={classes.tagline}>The database and memory for every agent</Text>
                </Box>
                <Group
                    gap={0}
                    component="nav"
                    aria-label="SurrealDB community"
                    className={classes.community}
                >
                    {COMMUNITY.map((item) => (
                        <Anchor
                            key={item.label}
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            underline="never"
                            aria-label={item.label}
                            title={item.label}
                            className={classes.social}
                        >
                            <Icon
                                path={item.icon}
                                size="sm"
                            />
                        </Anchor>
                    ))}
                </Group>
            </Box>
            <Box
                component="nav"
                aria-label="SurrealDB footer links"
                className={classes.columns}
            >
                {COLUMNS.map((column) => (
                    <Stack
                        key={column.heading}
                        gap={6}
                    >
                        <Eyebrow
                            component="h2"
                            className={classes.heading}
                        >
                            {column.heading}
                        </Eyebrow>
                        {column.links.map((link) => (
                            <FooterLink
                                key={link.label}
                                href={link.href}
                                data-cta={link.cta}
                            >
                                {link.label}
                            </FooterLink>
                        ))}
                    </Stack>
                ))}
            </Box>
            <Text className={classes.baseline}>&copy; SurrealDB 2026</Text>
        </Box>
    );
}
