<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Badge, Tab, TabList} from '@syntrofic/core';

export default defineComponent({
  name: "TabShowcase",
  setup() {
    const value = ref('inbox');
    const setValue = (next: typeof value.value) => { value.value = next; };
    return () => (h(TabList, { value: value.value, onChange: setValue }, { default: () => [h(Tab, { value: "inbox", label: "Inbox", endContent: h(Badge, { label: "3", variant: "info" }) })] }));
  },
});
</script>
