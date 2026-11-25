<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {HStack, Icon, Text, VStack, rtlStyles, useTreeFocus} from '@syntrofic/core';

import {assignElement} from './hookRefs';
import { ChevronDownIcon, ChevronRightIcon } from './blockIcons';
type FileNode = {
    name: string;
    children?: FileNode[];
};
const FILES: FileNode[] = [
    { name: 'src', children: [{ name: 'index.ts' }, { name: 'theme.ts' }] },
    { name: 'docs', children: [{ name: 'intro.md' }, { name: 'usage.md' }] },
    { name: 'package.json' },
    { name: 'README.md' },
];
const FOLDERS = new Set(FILES.filter(node => node.children != null).map(node => node.name));
export default defineComponent({
  name: "useTreeFocusHookUsage",
  setup() {
    const expanded = ref<ReadonlySet<string>>(new Set(['src']));
    const setExpanded = (next: ReadonlySet<string>) => { expanded.value = next; };
    const openFile = ref<string | null>(null);
    const setOpenFile = (next: string | null) => { openFile.value = next; };
    const toggle = (name: string) => setExpanded((() => {
        const next = new Set(expanded.value);
        if (!next.delete(name)) {
            next.add(name);
        }
        return next;
    })());
    const treeRef = ref<HTMLElement | null>(null);
    const { handleKeyDown, handleFocus } = useTreeFocus({
        treeEl: treeRef,
        hasRovingTabIndex: true,
        onToggleExpand: toggle,
        onActivate: (_item, name) => {
            if (name == null || FOLDERS.has(name)) {
                return false;
            }
            setOpenFile(name);
            return true;
        },
    });
    const renderRow = (node: FileNode, level: 1 | 2) => {
        const isFolder = node.children != null;
        const isExpanded = expanded.value.has(node.name);
        return (h(HStack, {
            key: node.name,
            role: "treeitem",
            "aria-level": level,
            "aria-expanded": isFolder ? isExpanded : undefined,
            "aria-selected": isFolder ? undefined : openFile.value === node.name,
            "data-tree-id": node.name,
            gap: 1,
            vAlign: "center",
            paddingInlineStart: isFolder ? 0 : level === 1 ? 5 : 10,
            onClick: () => (isFolder ? toggle(node.name) : setOpenFile(node.name))
        }, { default: () => [
                isFolder &&
                    (isExpanded ? (h(Icon, { icon: ChevronDownIcon })) : (h(Icon, { icon: ChevronRightIcon, class: rtlStyles.mirror }))),
                h(Text, { type: "body" }, { default: () => [node.name] })
            ] }));
    };
    return () => (h(VStack, { gap: 3, width: 240 }, { default: () => [
            h(VStack, {
                ref: assignElement(treeRef),
                role: "tree",
                "aria-label": "Files",
                gap: 1,
                onKeydown: handleKeyDown,
                onFocusin: handleFocus
            }, { default: () => [FILES.flatMap(node => [
                        renderRow(node, 1),
                        ...(expanded.value.has(node.name)
                            ? (node.children ?? []).map(child => renderRow(child, 2))
                            : []),
                    ])] }),
            h(Text, { type: "supporting" }, { default: () => [
                    "Open file: ",
                    openFile.value ?? 'none'
                ] })
        ] }));
  },
});
</script>
