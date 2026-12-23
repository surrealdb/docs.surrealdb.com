import { Box, Group, Title } from "@mantine/core";
import { Eyebrow } from "@surrealdb/ui";
import { Fragment } from "react";
import { usePageContext } from "vike-react/usePageContext";
import { PageContentActions } from "~/components/ContentActions";
import { PageAside, PageAsideCollapse } from "~/components/PageAside";
import { ReadingStatus } from "~/components/ReadingStatus";
import { RelatedContent } from "~/components/RelatedContent";
import type { PageData } from "~/utils/data";
import { CopyPageMenu } from "../CopyPageMenu";
import { Footer } from "../Footer";
import { InstallSkillsButton } from "../InstallSkillsButton";
import { useMobilePageNavigation } from "./mobile-menu";
import { PageNavigation } from "./page-navigation";
import { Shell, ShellPanel } from "./shell";
import { Sidebar } from "./sidebar";
import classes from "./style.module.scss";

export interface DefaultLayoutProps {
    data: PageData;
    children: React.ReactNode;
    showToc?: boolean;
    versionSelector?: React.ReactNode;
    /**
     * Draws the docs home, whose content brings its own heading and ways on.
     * The page's title row, "On this page", the feedback block and Previous
     * and Next are left out.
     */
    home?: boolean;
}

export function DefaultLayout({
    children,
    data,
    showToc = true,
    versionSelector,
    home = false,
}: DefaultLayoutProps) {
    // Below `lg` the rail is reached from the top bar's menu, which shows this
    // page's part of the docs below the sections.
    useMobilePageNavigation(data.navigation, data.startNavigation);
    const { urlPathname } = usePageContext();

    return (
        <Shell
            rail={
                <Sidebar
                    navigation={data.navigation}
                    groups={data.sectionNavigation}
                    versionSelector={versionSelector}
                />
            }
        >
            {home ? (
                <Box className={classes.contentArea}>
                    <Box className={classes.contentColumn}>
                        <ShellPanel>
                            <Box
                                component="main"
                                id="main-content"
                            >
                                {children}
                            </Box>
                        </ShellPanel>
                        <Footer />
                    </Box>
                </Box>
            ) : (
                <Box
                    className={classes.contentArea}
                    data-with-aside={showToc || undefined}
                >
                    <Box className={classes.contentColumn}>
                        <ShellPanel>
                            <Group
                                id="top"
                                align="flex-start"
                                justify="space-between"
                                wrap="nowrap"
                                gap="md"
                            >
                                <Box miw={0}>
                                    {data.breadcrumbs.length > 0 && (
                                        <Eyebrow
                                            className={classes.pageEyebrow}
                                            size="xs"
                                        >
                                            {data.breadcrumbs.map((breadcrumb, index) => (
                                                <Fragment key={breadcrumb}>
                                                    {index > 0 && (
                                                        <Box
                                                            component="span"
                                                            className={classes.pageEyebrowSeparator}
                                                            aria-hidden
                                                        >
                                                            /
                                                        </Box>
                                                    )}
                                                    {breadcrumb}
                                                </Fragment>
                                            ))}
                                        </Eyebrow>
                                    )}
                                    <Title
                                        order={1}
                                        className={classes.pageTitle}
                                    >
                                        {data.title}
                                    </Title>
                                    {data.contentHash && (
                                        <ReadingStatus
                                            key={urlPathname}
                                            path={urlPathname}
                                            hash={data.contentHash}
                                        />
                                    )}
                                </Box>
                                <Group
                                    gap="xs"
                                    wrap="nowrap"
                                    flex="none"
                                >
                                    <InstallSkillsButton />
                                    <CopyPageMenu />
                                </Group>
                            </Group>
                            {/*
                             * The frontmatter description is deliberately not
                             * rendered. It feeds `<meta name="description">`, the
                             * search index and `llms.txt`, which all want dense
                             * front-loaded terms, while the orienting sentence a
                             * reader needs is the page's own opening paragraph -
                             * which the docs voice already requires.
                             */}
                            {showToc && <PageAsideCollapse headings={data.headings} />}
                            <Box
                                mt="xl"
                                component="main"
                                id="main-content"
                            >
                                {children}
                            </Box>
                            <RelatedContent items={data.related ?? []} />
                        </ShellPanel>
                        {/*
                         * Previous and Next come straight after the page, so a
                         * reader moving through a section does not pass the
                         * feedback buttons on the way.
                         */}
                        <PageNavigation adjacent={data.adjacent} />
                        <ShellPanel compact>
                            <PageContentActions
                                contentPath={data.contentPath}
                                lastModified={data.lastModified}
                            />
                        </ShellPanel>
                        {/*
                         * The footer sits in the content column, under the page, so
                         * the rail and "On this page" stay pinned to the very end.
                         */}
                        <Footer />
                    </Box>
                    {showToc && <PageAside headings={data.headings} />}
                </Box>
            )}
        </Shell>
    );
}
