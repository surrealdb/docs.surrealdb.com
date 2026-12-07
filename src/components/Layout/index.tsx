import { Box, Divider, Group, Title } from "@mantine/core";
import { Eyebrow } from "@surrealdb/ui";
import { Fragment } from "react";
import { PageContentActions } from "~/components/ContentActions";
import { PageAside, PageAsideCollapse } from "~/components/PageAside";
import { RelatedContent } from "~/components/RelatedContent";
import { SidebarToggle } from "~/components/SidebarToggle";
import { useSidebarCollapsed } from "~/components/SidebarToggle/use-sidebar-collapsed";
import type { PageData } from "~/utils/data";
import { CopyPageMenu } from "../CopyPageMenu";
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
}

export function DefaultLayout({
    children,
    data,
    showToc = true,
    versionSelector,
}: DefaultLayoutProps) {
    // Below `lg` the rail is reached from the top bar's menu, which shows this
    // page's part of the docs below the sections.
    useMobilePageNavigation(data.navigation);

    const [sidebarCollapsed, toggleSidebar] = useSidebarCollapsed();

    return (
        <Shell
            sidebarCollapsed={sidebarCollapsed}
            rail={
                <Sidebar
                    navigation={data.navigation}
                    groups={data.sectionNavigation}
                    versionSelector={versionSelector}
                />
            }
        >
            <Box
                className={classes.contentArea}
                data-with-aside={showToc || undefined}
            >
                <Box className={classes.contentColumn}>
                    <ShellPanel measure={!sidebarCollapsed}>
                        <SidebarToggle
                            collapsed={sidebarCollapsed}
                            onToggle={toggleSidebar}
                        />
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
                            </Box>
                            <CopyPageMenu />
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
                        <Divider my="3xl" />
                        <PageContentActions
                            contentPath={data.contentPath}
                            lastModified={data.lastModified}
                        />
                    </ShellPanel>
                    <PageNavigation navigation={data.navigation} />
                </Box>
                {showToc && <PageAside headings={data.headings} />}
            </Box>
        </Shell>
    );
}
