<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref, watch} from 'vue';
import {Button, Card, HStack, Text, TextInput, VStack, useFocusTrap} from '@syntrofic/core';

import {assignElement} from './hookRefs';
export default defineComponent({
  name: "useFocusTrapHookUsage",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (next: typeof isOpen.value) => { isOpen.value = next; };
    const title = ref('Update onboarding guide');
    const setTitle = (next: typeof title.value) => { title.value = next; };
    const draft = ref(title.value);
    const setDraft = (next: typeof draft.value) => { draft.value = next; };
    const close = () => setIsOpen(false);
    const { containerRef, focusFirst } = useFocusTrap<HTMLDivElement>({
        isActive: isOpen,
        onEscape: close,
    });
    // Runs after commit, once the panel is mounted and useFocusTrap has recorded
    // the opener, so closing the panel returns focus to it.
    watch(isOpen, () => {
        if (isOpen.value) {
            focusFirst();
        }
    }, { flush: 'post' });
    return () => (h(HStack, { gap: 4, vAlign: "start" }, { default: () => [
            h(VStack, { gap: 2 }, { default: () => [
                    h(Text, { type: "body", weight: "bold" }, { default: () => [title.value] }),
                    h(Button, { label: "Quick edit", onClick: () => {
                            setDraft(title.value);
                            setIsOpen(true);
                        } })
                ] }),
            isOpen.value && (h(Card, {
                ref: assignElement(containerRef),
                role: "dialog",
                "aria-label": "Quick edit",
                width: 280,
                padding: 4
            }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                            h(TextInput, { label: "Title", value: draft.value, onChange: setDraft }),
                            h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                    h(Button, { label: "Cancel", variant: "secondary", onClick: close }),
                                    h(Button, { label: "Save", variant: "primary", onClick: () => {
                                            setTitle(draft.value);
                                            close();
                                        } })
                                ] })
                        ] })] }))
        ] }));
  },
});
</script>
