<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector} from '@syntrofic/core';

export default defineComponent({
  name: "SelectorWithSections",
  setup() {
    const value = ref<string | null | undefined>();
    return () => (h(Selector, {
        controlStyle: { width: "300px" },
        label: "Office",
        options: [
            {
                type: 'section',
                title: 'North America',
                options: [
                    { value: 'nyc', label: 'New York' },
                    { value: 'sf', label: 'San Francisco' },
                    { value: 'sea', label: 'Seattle' },
                ],
            },
            {
                type: 'section',
                title: 'Europe',
                options: [
                    { value: 'ldn', label: 'London' },
                    { value: 'ber', label: 'Berlin' },
                ],
            },
            {
                type: 'section',
                title: 'Asia Pacific',
                options: [
                    { value: 'tyo', label: 'Tokyo' },
                    { value: 'sgp', label: 'Singapore' },
                ],
            },
        ],
        value: value.value,
        onChange: (next: string | null) => { value.value = next; },
        placeholder: "Choose an office..."
    }));
  },
});
</script>
