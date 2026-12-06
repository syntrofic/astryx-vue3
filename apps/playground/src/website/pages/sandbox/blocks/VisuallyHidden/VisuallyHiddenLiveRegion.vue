<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, Text, VStack, VisuallyHidden, useAnnounce} from '@syntrofic/core';

const columns = ['Backlog', 'In progress', 'Done'] as const;
export default defineComponent({
  name: "VisuallyHiddenLiveRegion",
  setup() {
    const column = ref(0);
    const announce = useAnnounce();
    function move() {
        const next = (column.value + 1) % columns.length;
        column.value = next;
        // VisuallyHidden is not a live region. useAnnounce speaks the change.
        announce(`Task moved to ${columns[next]}`);
    }
    return () => (h(VStack, { gap: 4, hAlign: "start" }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Drag-and-drop and other visual-only changes are silent to screen readers. useAnnounce narrates them."] }),
            h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                    h(Button, { label: "Move task", variant: "secondary", onClick: move }),
                    h(Text, { type: "body" }, { default: () => [
                            "Task is in",
                            ' ',
                            h(Text, { as: "span", weight: "bold" }, { default: () => [columns[column.value]] }),
                            h(VisuallyHidden, null, { default: () => [`, of ${columns.length} columns`] })
                        ] })
                ] })
        ] }));
  },
});
</script>
