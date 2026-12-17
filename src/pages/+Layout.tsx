// https://vike.dev/Layout

import { MantineProvider, mergeThemeOverrides, rem } from "@mantine/core";
import { MANTINE_THEME, StackerProvider, surrealCssVariablesResolver } from "@surrealdb/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { PageFrame } from "~/components/Layout/frame";
import { handOverDocumentLinks } from "~/utils/document-links";

/**
 * The kit's theme with every body type size one pixel larger, for the docs'
 * long-form reading. Shape, colour and weights are the kit's own.
 */
const DOCS_THEME = mergeThemeOverrides(MANTINE_THEME, {
    respectReducedMotion: true,
    fontSizes: { xs: rem(13), sm: rem(14), md: rem(15), lg: rem(17), xl: rem(19) },
});

export default function Layout({ children }: { children: ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        retry: false,
                    },
                },
            }),
    );

    // Links to files and server routes, which the client router would render
    // as a 404; see `~/utils/document-links`.
    useEffect(() => handOverDocumentLinks(), []);

    return (
        <QueryClientProvider client={queryClient}>
            <MantineProvider
                theme={DOCS_THEME}
                defaultColorScheme="dark"
                cssVariablesResolver={surrealCssVariablesResolver}
            >
                <StackerProvider>
                    <PageFrame>{children}</PageFrame>
                </StackerProvider>
            </MantineProvider>
        </QueryClientProvider>
    );
}
