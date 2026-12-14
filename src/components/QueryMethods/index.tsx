import { QUERY_METHODS } from "~/utils/query-methods";
import { Boxes } from "../Boxes";
import { IconBox } from "../IconBox";

/** A card for each way to send a query to SurrealDB. */
export function QueryMethods() {
    return (
        <Boxes columns={2}>
            {QUERY_METHODS.map((method) => (
                <IconBox
                    key={method.id}
                    title={method.name}
                    description={method.description}
                    href={method.href}
                />
            ))}
        </Boxes>
    );
}
