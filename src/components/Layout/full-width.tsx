import { Box, Stack } from "@mantine/core";
import { RailModel, RailOverview } from "./rail";
import { Shell, ShellContent } from "./shell";

export interface FullWidthLayoutProps {
    children: React.ReactNode;
}

/**
 * A page with no documentation tree - the error page. The rail offers the
 * product switch and the sections, so a dead end still has a way out.
 */
export function FullWidthLayout({ children }: FullWidthLayoutProps) {
    return (
        <Shell
            rail={
                <Stack gap="xl">
                    <RailModel />
                    <RailOverview />
                </Stack>
            }
        >
            <ShellContent>
                <Box
                    component="main"
                    id="main-content"
                >
                    {children}
                </Box>
            </ShellContent>
        </Shell>
    );
}
