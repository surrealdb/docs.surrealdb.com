import { getIconScope } from "~/lib/icon-scope";
import { SDKS } from "~/utils/sdks";
import { Boxes } from "../Boxes";
import { IconBox } from "../IconBox";

/** A card for each official SDK, linking to its quickstart. */
export function SdkCards() {
    const scope = getIconScope();

    return (
        <Boxes columns={3}>
            {SDKS.map((sdk) => (
                <IconBox
                    key={sdk.id}
                    title={sdk.name}
                    href={sdk.href}
                    icon={{ light: scope[`Light${sdk.icon}`], dark: scope[`Dark${sdk.icon}`] }}
                />
            ))}
        </Boxes>
    );
}
