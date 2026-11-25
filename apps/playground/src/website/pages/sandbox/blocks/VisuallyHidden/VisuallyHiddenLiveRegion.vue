<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, HStack, Text, VStack, VisuallyHidden} from '@syntrofic/core';

const columns = ['Backlog', 'In progress', 'Done'] as const;
export default defineComponent({
  name: "VisuallyHiddenLiveRegion",
  setup() {
    const column = ref(0);
    const setColumn = (next: typeof column.value) => { column.value = next; };
    function move() {
        setColumn((column.value + 1) % columns.length);
    }
    return () => (h(VStack, { gap: 4, hAlign: "start" }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Drag-and-drop and other visual-only changes are silent to screen readers. A live region narrates them."] }),
            h(HStack, { gap: 3, vAlign: "center" }, { default: () => [
                    h(Button, { label: "Move task", variant: "secondary", onClick: move }),
                    h(Text, { type: "body" }, { default: () => [
                            "Task is in",
                            ' ',
                            h(Text, { as: "span", weight: "bold" }, { default: () => [columns[column.value]] })
                        ] })
                ] }),
            h(VisuallyHidden, { as: "div", "aria-live": "polite" }, { default: () => [`Task moved to ${columns[column.value]}`] })
        ] }));
  },
});
</script>
