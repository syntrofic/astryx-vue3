<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Text, ToggleButton, ToggleButtonGroup, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "ToggleButtonGroupVertical",
  setup() {
    const view = ref<string | null>('grid');
    const setView = (next: string | null) => { view.value = next; };
    const filters = ref<string[]>(['active']);
    const setFilters = (next: string[]) => { filters.value = next; };
    return () => (h(VStack, { gap: 4 }, { default: () => [
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "label", color: "secondary" }, { default: () => ["Single select"] }),
                    h(ToggleButtonGroup, {
                        orientation: "vertical",
                        value: view.value,
                        onChange: setView,
                        label: "View mode"
                    }, { default: () => [
                            h(ToggleButton, { value: "list", label: "List" }),
                            h(ToggleButton, { value: "grid", label: "Grid" }),
                            h(ToggleButton, { value: "board", label: "Board" })
                        ] })
                ] }),
            h(VStack, { gap: 1 }, { default: () => [
                    h(Text, { type: "label", color: "secondary" }, { default: () => ["Multi select"] }),
                    h(ToggleButtonGroup, {
                        orientation: "vertical",
                        type: "multiple",
                        value: filters.value,
                        onChange: setFilters,
                        label: "Status filters"
                    }, { default: () => [
                            h(ToggleButton, { value: "active", label: "Active" }),
                            h(ToggleButton, { value: "pending", label: "Pending" }),
                            h(ToggleButton, { value: "closed", label: "Closed" })
                        ] })
                ] })
        ] }));
  },
});
</script>
