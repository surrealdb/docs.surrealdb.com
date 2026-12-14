/** An official SDK, as the docs list it wherever a reader chooses a language. */
export interface SdkSummary {
    id: string;
    name: string;
    /** The SDK's quickstart page. */
    href: string;
    /** The icon pair in the icon scope, `Light<icon>` and `Dark<icon>`. */
    icon: string;
}

/** The official SDKs, in the order the docs list them. Add a new SDK here and every list shows it. */
export const SDKS: SdkSummary[] = [
    { id: "rust", name: "Rust", href: "/docs/languages/rust", icon: "Rust" },
    {
        id: "javascript",
        name: "JavaScript",
        href: "/docs/languages/javascript",
        icon: "JavaScript",
    },
    { id: "python", name: "Python", href: "/docs/languages/python", icon: "Python" },
    { id: "golang", name: "Go", href: "/docs/languages/golang", icon: "Golang" },
    { id: "dotnet", name: ".NET", href: "/docs/languages/dotnet", icon: "Dotnet" },
    { id: "java", name: "Java", href: "/docs/languages/java", icon: "Java" },
    { id: "kotlin", name: "Kotlin", href: "/docs/languages/kotlin", icon: "Kotlin" },
    { id: "php", name: "PHP", href: "/docs/languages/php", icon: "Php" },
    { id: "swift", name: "Swift", href: "/docs/languages/swift", icon: "Swift" },
    { id: "mojo", name: "Mojo", href: "/docs/languages/mojo", icon: "Mojo" },
];
