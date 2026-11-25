<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector} from '@syntrofic/core';

export default defineComponent({
  name: "SelectorShowcase",
  setup() {
    const value = ref<string | null | undefined>();
    return () => (h(Selector, {
        controlStyle: { width: "300px" },
        label: "Fruit",
        options: ['Apple', 'Banana', 'Orange', 'Mango', 'Pineapple'],
        placeholder: "Select a fruit...",
        value: value.value,
        onChange: (next: string | null) => { value.value = next; }
    }));
  },
});
</script>
