<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector} from '@syntrofic/core';

const OPTIONS = ['Design', 'Engineering', 'Marketing', 'Operations'];
export default defineComponent({
  name: "MultiSelectorBottomSheet",
  setup() {
    const value = ref<string[]>([]);
    return () => (h("div", { style: { width: "320px", maxWidth: '100%' } }, [h(MultiSelector, {
            label: "Teams",
            options: OPTIONS,
            value: value.value,
            onChange: (next: string[]) => { value.value = next; },
            placeholder: "Choose teams",
            hasSelectAll: true,
            presentation: "bottom-sheet"
        })]));
  },
});
</script>
