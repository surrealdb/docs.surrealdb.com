/** A way to send a query to SurrealDB, as the docs list it wherever a reader chooses one. */
export interface QueryMethod {
    id: string;
    name: string;
    description: string;
    href: string;
}

/**
 * The ways to query SurrealDB, most direct first. Add a new way here and every
 * page that shows `<QueryMethods />` lists it.
 */
export const QUERY_METHODS: QueryMethod[] = [
    {
        id: "studio",
        name: "SurrealDB Studio",
        description: "Write queries in the browser and see the results as tables.",
        href: "/docs/learn/querying/surrealql/executing-queries/via-studio",
    },
    {
        id: "cli",
        name: "Command line",
        description: "Run SurrealQL in a shell with surreal db sql, or pipe in a file.",
        href: "/docs/learn/querying/surrealql/executing-queries/via-cli",
    },
    {
        id: "sdks",
        name: "SDKs",
        description: "Send queries from application code in ten languages.",
        href: "/docs/learn/querying/surrealql/executing-queries/via-sdks",
    },
    {
        id: "http",
        name: "HTTP",
        description: "Post SurrealQL to the /sql endpoint from any HTTP client.",
        href: "/docs/learn/querying/surrealql/executing-queries/via-http",
    },
    {
        id: "graphql",
        name: "GraphQL",
        description: "Query tables through a generated GraphQL schema.",
        href: "/docs/learn/querying/graphql/overview",
    },
    {
        id: "gql",
        name: "GQL",
        description: "Run ISO graph pattern queries on the /gql endpoint.",
        href: "/docs/learn/querying/gql/overview",
    },
    {
        id: "postgres",
        name: "Postgres clients",
        description: "Connect psql, JDBC and other Postgres drivers over the wire protocol.",
        href: "/docs/reference/protocols/postgres-protocol",
    },
    {
        id: "mongodb",
        name: "MongoDB queries",
        description: "Run MongoDB-style queries on SurrealDB with the mql.js driver.",
        href: "https://github.com/surrealdb/mql.js",
    },
];
