/** A question with the answers that lead to the next question or to a statement. */
export interface PickerQuestion {
    id: string;
    question: string;
    answers: PickerAnswer[];
}

export interface PickerAnswer {
    label: string;
    /** The id of the next question, or the name of the statement that ends the path. */
    next: { question: string } | { statement: string };
}

export interface PickerStatement {
    name: string;
    href: string;
    description: string;
}

/** The statements a path can end at, keyed by name. */
export const PICKER_STATEMENTS: Record<string, PickerStatement> = {
    CREATE: {
        name: "CREATE",
        href: "/docs/reference/query-language/statements/create",
        description:
            "Creates records, and fails if a record with the same ID exists. It can create several kinds of record in one statement and supports VERSION.",
    },
    INSERT: {
        name: "INSERT",
        href: "/docs/reference/query-language/statements/insert",
        description:
            "Creates one or many records of one table from a list of objects, and can run ON DUPLICATE KEY UPDATE when an ID already exists.",
    },
    RELATE: {
        name: "RELATE",
        href: "/docs/reference/query-language/statements/relate",
        description: "Creates a single graph edge between two records.",
    },
    UPDATE: {
        name: "UPDATE",
        href: "/docs/reference/query-language/statements/update",
        description: "Changes records that already exist, and creates nothing.",
    },
    UPSERT: {
        name: "UPSERT",
        href: "/docs/reference/query-language/statements/upsert",
        description: "Updates a record if it exists, and creates it if it does not.",
    },
};

/** The question the picker starts at. */
export const PICKER_START = "goal";

/**
 * The questions of the picker, in the order of the flowchart that it replaces.
 * Every path ends at one of `PICKER_STATEMENTS`.
 */
export const PICKER_QUESTIONS: Record<string, PickerQuestion> = {
    goal: {
        id: "goal",
        question: "What do you want to do?",
        answers: [
            { label: "Create a record", next: { question: "create-kind" } },
            { label: "Update a record", next: { question: "update-kind" } },
        ],
    },
    "create-kind": {
        id: "create-kind",
        question: "What kind of record?",
        answers: [
            { label: "A graph edge that links two records", next: { question: "edge-count" } },
            { label: "A regular standalone record", next: { question: "mixed-types" } },
        ],
    },
    "edge-count": {
        id: "edge-count",
        question: "How many edges?",
        answers: [
            { label: "One", next: { statement: "RELATE" } },
            { label: "More than one", next: { statement: "INSERT" } },
        ],
    },
    "mixed-types": {
        id: "mixed-types",
        question: "Do you need more than one type of record in a single statement?",
        answers: [
            { label: "Yes", next: { statement: "CREATE" } },
            { label: "No", next: { question: "version" } },
        ],
    },
    version: {
        id: "version",
        question: "Do you need VERSION, to query the database as it was at a previous time?",
        answers: [
            { label: "Yes", next: { statement: "CREATE" } },
            { label: "No", next: { question: "duplicate" } },
        ],
    },
    duplicate: {
        id: "duplicate",
        question: "Do you need logic for the case that a record with the same ID already exists?",
        answers: [
            { label: "Yes", next: { statement: "INSERT" } },
            { label: "No", next: { statement: "CREATE" } },
        ],
    },
    "update-kind": {
        id: "update-kind",
        question: "What kind of update?",
        answers: [
            { label: "Only update records that exist", next: { statement: "UPDATE" } },
            { label: "Update, otherwise insert a new record", next: { statement: "UPSERT" } },
        ],
    },
};
