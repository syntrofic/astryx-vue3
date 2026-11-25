<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector} from '@syntrofic/core';

const OPTIONS = [
    { value: 'design', label: 'Design' },
    { value: 'engineering', label: 'Engineering' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'operations', label: 'Operations' },
];
export default defineComponent({
  name: "SelectorBottomSheet",
  setup() {
    const value = ref<string | null | undefined>();
    return () => (h("div", { style: { width: "320px", maxWidth: '100%' } }, [h(Selector, {
            label: "Team",
            options: OPTIONS,
            value: value.value,
            onChange: (next: string | null) => { value.value = next; },
            placeholder: "Choose a team",
            presentation: "bottom-sheet"
        })]));
  },
});
</script>
