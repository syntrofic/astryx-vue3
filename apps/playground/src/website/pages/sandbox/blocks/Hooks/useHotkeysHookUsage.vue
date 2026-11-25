<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, Dialog, DialogHeader, HStack, Kbd, Layout, LayoutContent, StackItem, Switch, Text, TextInput, VStack, useHotkeys} from '@syntrofic/core';

import {assignElement} from './hookRefs';

export default defineComponent({
  name: "useHotkeysHookUsage",
  setup() {
    const searchRef = ref<HTMLInputElement | null>(null);
    const query = ref('');
    const setQuery = (next: typeof query.value) => { query.value = next; };
    const isHelpOpen = ref(false);
    const setIsHelpOpen = (next: typeof isHelpOpen.value) => { isHelpOpen.value = next; };
    // Single-character shortcuts need an off switch (WCAG 2.1.4).
    const hasShortcuts = ref(true);
    const setHasShortcuts = (next: typeof hasShortcuts.value) => { hasShortcuts.value = next; };
    useHotkeys(() => [
        {
            keys: '/',
            onPress: () => searchRef.value?.focus(),
            isDisabled: !hasShortcuts.value,
        },
        {
            keys: '?',
            onPress: () => setIsHelpOpen(true),
            isDisabled: !hasShortcuts.value,
        },
    ]);
    return () => (h(Card, { width: 480, maxWidth: "100%", padding: 4 }, { default: () => [
            h(VStack, { gap: 3 }, { default: () => [
                    h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                            h(StackItem, { size: "fill" }, { default: () => [h(TextInput, {
                                        ref: assignElement(searchRef),
                                        label: "Search",
                                        isLabelHidden: true,
                                        placeholder: "Search projects",
                                        value: query.value,
                                        onChange: setQuery
                                    })] }),
                            h(Button, { label: "Shortcuts", onClick: () => setIsHelpOpen(true) })
                        ] }),
                    h(Switch, { label: "Single-key shortcuts", value: hasShortcuts.value, onChange: setHasShortcuts })
                ] }),
            h(Dialog, { isOpen: isHelpOpen.value, onOpenChange: setIsHelpOpen }, { default: () => [h(Layout, null, {
                        header: () => h(DialogHeader, { title: "Keyboard shortcuts", onOpenChange: setIsHelpOpen }),
                        content: () => h(LayoutContent, null, { default: () => [h(VStack, { gap: 2 }, { default: () => [
                                        h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                                                h(Kbd, { keys: "/" }),
                                                h(Text, { type: "body" }, { default: () => ["Focus search"] })
                                            ] }),
                                        h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                                                h(Kbd, { keys: "?" }),
                                                h(Text, { type: "body" }, { default: () => ["Show this help"] })
                                            ] })
                                    ] })] })
                    })] })
        ] }));
  },
});
</script>
