import { Button, Group } from "@mantine/core";
import { createContext, useContext, useEffect, useId, useRef, useSyncExternalStore } from "react";

interface TreeNode {
    parent: string | null;
    opened: boolean;
    setOpened: (opened: boolean) => void;
}

/**
 * The open state of every entry in a navigation tree that can be opened. Each
 * entry keeps its own state and reports it here, so one control can open or
 * close a whole level without every entry being lifted into a shared store.
 */
class TreeStore {
    private nodes = new Map<string, TreeNode>();
    private listeners = new Set<() => void>();
    private version = 0;

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    getVersion = () => this.version;

    private changed() {
        this.version += 1;
        for (const listener of this.listeners) listener();
    }

    set(id: string, node: TreeNode) {
        this.nodes.set(id, node);
        this.changed();
    }

    delete(id: string) {
        if (this.nodes.delete(id)) this.changed();
    }

    /** Whether the entry is on screen: it and every entry above it is open. */
    private shown(id: string): boolean {
        let node = this.nodes.get(id);

        while (node) {
            if (!node.opened) return false;
            node = node.parent ? this.nodes.get(node.parent) : undefined;
        }

        return true;
    }

    /** Closed entries whose parent is open, or that have none: the next level down. */
    private toExpand() {
        return [...this.nodes.entries()].filter(
            ([, node]) => !node.opened && (node.parent === null || this.shown(node.parent)),
        );
    }

    /** Open entries with no open entry inside them: the deepest level that is showing. */
    private toCollapse() {
        const hasOpenChild = new Set<string>();

        for (const node of this.nodes.values()) {
            if (node.opened && node.parent) hasOpenChild.add(node.parent);
        }

        return [...this.nodes.entries()].filter(
            ([id, node]) => node.opened && !hasOpenChild.has(id) && this.shown(id),
        );
    }

    canExpand() {
        return this.toExpand().length > 0;
    }

    canCollapse() {
        return this.toCollapse().length > 0;
    }

    expand() {
        for (const [, node] of this.toExpand()) node.setOpened(true);
    }

    collapse() {
        for (const [, node] of this.toCollapse()) node.setOpened(false);
    }
}

const TreeContext = createContext<TreeStore | null>(null);
const ParentContext = createContext<string | null>(null);

/** Holds the open state of the entries below it, for `TreeControls` to act on. */
export function TreeProvider({ children }: { children: React.ReactNode }) {
    const store = useRef<TreeStore>(null);
    store.current ??= new TreeStore();

    return <TreeContext.Provider value={store.current}>{children}</TreeContext.Provider>;
}

/** Reports an entry's state to the tree it is in, and returns the entry's id. */
export function useTreeNode(opened: boolean, setOpened: (opened: boolean) => void) {
    const store = useContext(TreeContext);
    const parent = useContext(ParentContext);
    const id = useId();
    const setter = useRef(setOpened);
    setter.current = setOpened;

    useEffect(() => {
        store?.set(id, { parent, opened, setOpened: (value) => setter.current(value) });
    }, [store, id, parent, opened]);

    useEffect(() => () => store?.delete(id), [store, id]);

    return id;
}

/** Marks the entries inside it as children of the entry with this id. */
export function TreeParent({ id, children }: { id: string; children: React.ReactNode }) {
    return <ParentContext.Provider value={id}>{children}</ParentContext.Provider>;
}

/**
 * Opens the next level of the tree, or closes the deepest open one. Opening
 * acts on every closed entry directly inside an open one, and closing on every
 * open entry that has none open inside it, so repeated use walks through the
 * levels one at a time.
 */
export function TreeControls() {
    const store = useContext(TreeContext);
    useSyncExternalStore(
        store?.subscribe ?? (() => () => {}),
        store?.getVersion ?? (() => 0),
        () => 0,
    );

    if (!store) return null;

    return (
        <Group
            gap="xs"
            wrap="nowrap"
            role="group"
            aria-label="Expand or collapse the pages below"
        >
            <Button
                size="compact-sm"
                variant="default"
                radius={999}
                flex={1}
                disabled={!store.canExpand()}
                onClick={() => store.expand()}
            >
                Expand
            </Button>
            <Button
                size="compact-sm"
                variant="default"
                radius={999}
                flex={1}
                disabled={!store.canCollapse()}
                onClick={() => store.collapse()}
            >
                Collapse
            </Button>
        </Group>
    );
}
