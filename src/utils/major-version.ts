import { MAJOR_VERSION_KEY, selectSyncedTab, useSyncedTab } from "~/utils/synced-tabs";

export interface MajorVersion {
    major: number;
    /** The tab label a page uses for this version's content. */
    label: string;
}

/** The major versions the docs cover, newest first. The first is the default. */
export const MAJOR_VERSIONS: readonly MajorVersion[] = [
    { major: 4, label: "SurrealDB 4.x" },
    { major: 3, label: "SurrealDB 3.x" },
];

const LATEST = MAJOR_VERSIONS[0] as MajorVersion;

/** The major version the reader has selected, from the header menu or any version tab. */
export function useMajorVersion(): MajorVersion {
    const label = useSyncedTab(MAJOR_VERSION_KEY);

    return MAJOR_VERSIONS.find((version) => version.label === label) ?? LATEST;
}

export function selectMajorVersion(version: MajorVersion) {
    selectSyncedTab(MAJOR_VERSION_KEY, version.label);
}
