<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Tab, TabList, TabMenu} from '@syntrofic/core';

export default defineComponent({
  name: "TabMenuShowcase",
  setup() {
    const value = ref('settings');
    const setValue = (next: typeof value.value) => { value.value = next; };
    return () => (h(TabList, { value: value.value, onChange: setValue }, { default: () => [
            h(Tab, { value: "overview", label: "Overview" }),
            h(Tab, { value: "activity", label: "Activity" }),
            h(TabMenu, { label: "More", options: [
                    { value: 'settings', label: 'Settings' },
                    { value: 'integrations', label: 'Integrations' },
                    { value: 'billing', label: 'Billing' },
                ] })
        ] }));
  },
});
</script>
