<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector} from '@syntrofic/core';

const countries = [
    'United States',
    'United Kingdom',
    'Canada',
    'Australia',
    'Germany',
    'France',
    'Japan',
    'Brazil',
    'India',
    'Mexico',
];
export default defineComponent({
  name: "MultiSelectorSearchableMultiSelector",
  setup() {
    const value = ref<string[]>([]);
    return () => (h("div", { style: { width: "300px" } }, [h(MultiSelector, {
            label: "Countries",
            options: countries,
            value: value.value,
            onChange: (next: string[]) => { value.value = next; },
            hasSearch: true,
            hasSelectAll: true,
            placeholder: "Select countries..."
        })]));
  },
});
</script>
