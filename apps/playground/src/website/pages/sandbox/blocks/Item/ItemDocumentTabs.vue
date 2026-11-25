<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Divider, HStack, Icon, IconButton, Item, mergeProps, useContainerReveal} from '@syntrofic/core';

import { FileIcon, AddIcon, CloseIcon } from './blockIcons';
const TABS = [
    { name: 'Project brief', isActive: true },
    { name: 'Research notes', isActive: false },
    { name: 'Interaction prototype', isActive: false },
];
const styles = {
    strip: { minWidth: "0px", flexShrink: 1, scrollbarWidth: 'none' },
    rule: { height: "16px" },
    hidden: { visibility: 'hidden' },
    tab: { flexShrink: 1, width: "164px", minWidth: "96px" },
    action: { margin: 'calc(-1 * var(--spacing-1))', transitionProperty: 'none' },
} as const;
const DocumentTab = defineComponent({props: {name: {type: String, required: true}, isActive: Boolean}, setup(props) {
    const { getContainerProps, getContentRevealProps } = useContainerReveal();
    return () => {
    const {name, isActive} = props;
    const revealProps = getContentRevealProps({
        forceVisibility: isActive ? 'shown' : undefined,
        isLayoutPreserved: true,
    });
    return (h(Item, {
        label: name,
        density: "compact",
        isSelected: isActive,
        onClick: () => { },
        "aria-current": isActive ? 'true' : undefined,
        ...getContainerProps(),
        startContent: h(Icon, { icon: FileIcon, size: "sm", color: isActive ? 'primary' : 'secondary' }),
        endContent: h(IconButton, {
            label: `Close ${name}`,
            variant: "ghost",
            size: "sm",
            icon: h(Icon, { icon: CloseIcon, size: "sm" }),
            ...mergeProps(revealProps, { style: { ...styles.action } })
        }),
        style: styles.tab
    }));
    };
}});
export default defineComponent({
  name: "ItemDocumentTabs",
  setup() {
    return () => (h(HStack, {
        width: "100%",
        maxWidth: 600,
        gap: 0.5,
        vAlign: "center"
    }, { default: () => [
            h(HStack, {
                role: "group",
                "aria-label": "Open documents",
                vAlign: "center",
                paddingInline: 2,
                paddingBlock: 1,
                isScrollable: true,
                style: styles.strip
            }, { default: () => [TABS.map((tab, index) => (h(Fragment, { key: tab.name }, [
                            index > 0 ? (h(Divider, { orientation: "vertical", style: [
                                    styles.rule,
                                    (TABS[index - 1]?.isActive || tab.isActive) && styles.hidden,
                                ] })) : null,
                            h(DocumentTab, { ...tab })
                        ])))] }),
            h(IconButton, {
                label: "New document",
                tooltip: "New document",
                variant: "ghost",
                size: "sm",
                icon: h(Icon, { icon: AddIcon, size: "sm", color: "secondary" })
            })
        ] }));
  },
});
</script>
