<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector} from '@syntrofic/core';

export default defineComponent({
  name: "SelectorClearable",
  setup() {
    const value = ref<string | null | undefined>('engineering');
    return () => (h(Selector, {
        controlStyle: { width: "300px" },
        label: "Department",
        options: [
            { value: 'engineering', label: 'Engineering' },
            { value: 'design', label: 'Design' },
            { value: 'marketing', label: 'Marketing' },
            { value: 'sales', label: 'Sales' },
        ],
        value: value.value,
        onChange: (next: string | null) => { value.value = next; },
        placeholder: "Choose a department...",
        hasClear: true
    }));
  },
});
</script>
