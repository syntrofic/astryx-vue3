<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector} from '@syntrofic/core';

export default defineComponent({
  name: "MultiSelectorShowcase",
  setup() {
    const value = ref<string[]>([]);
    return () => (h("div", { style: { width: "300px" } }, [h(MultiSelector, {
            label: "Columns",
            options: ['Name', 'Email', 'Role', 'Status', 'Created'],
            value: value.value,
            onChange: (next: string[]) => { value.value = next; },
            placeholder: "Select columns..."
        })]));
  },
});
</script>
