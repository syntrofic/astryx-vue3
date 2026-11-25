<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Card, VStack, useListFocus, useToast} from '@syntrofic/core';

import {assignElement} from './hookRefs';
const RECENT_FILES = [
    'Q3 roadmap.pdf',
    'Budget 2026.xlsx',
    'Offsite notes.docx',
    'Launch checklist.md',
];
export default defineComponent({
  name: "useListFocusHookUsage",
  setup() {
    const showToast = useToast();
    const { listRef, handleKeyDown, handleFocus } = useListFocus({
        itemSelector: 'button',
        orientation: 'vertical',
        wrap: true,
        hasHomeEnd: true,
        hasRovingTabIndex: true,
    });
    return () => (h(Card, { width: 320, padding: 2 }, { default: () => [h(VStack, {
                ref: assignElement(listRef),
                role: "toolbar",
                "aria-label": "Recent files",
                "aria-orientation": "vertical",
                gap: 1,
                onKeydown: handleKeyDown,
                onFocusin: handleFocus
            }, { default: () => [RECENT_FILES.map(name => (h(Button, {
                        key: name,
                        label: name,
                        variant: "ghost",
                        onClick: () => showToast({ body: `Demo: ${name} would open here` })
                    })))] })] }));
  },
});
</script>
