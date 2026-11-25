<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Tab, TabList, TabMenu} from '@syntrofic/core';

export default defineComponent({
  name: "TabMenuBasic",
  setup() {
    const value = ref('overview');
    const setValue = (next: typeof value.value) => { value.value = next; };
    return () => (h(TabList, { value: value.value, onChange: setValue }, { default: () => [
            h(Tab, { value: "overview", label: "Overview" }),
            h(Tab, { value: "activity", label: "Activity" }),
            h(TabMenu, { label: "More", options: [
                    { value: 'settings', label: 'Settings' },
                    { value: 'billing', label: 'Billing' },
                ] })
        ] }));
  },
});
</script>
