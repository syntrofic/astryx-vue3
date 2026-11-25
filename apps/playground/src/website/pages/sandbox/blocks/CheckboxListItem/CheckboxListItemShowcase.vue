<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core';

export default defineComponent({
  name: "CheckboxListItemShowcase",
  setup() {
    const value = ref<string[]>(['updates', 'security']);
    const setValue = (next: string[]) => { value.value = next; };
    return () => (h(CheckboxList, {
        label: "Email preferences",
        value: value.value,
        onChange: setValue,
        hasDividers: true
    }, { default: () => [
            h(CheckboxListItem, { label: "Product updates", value: "updates", description: "New features and improvements" }),
            h(CheckboxListItem, { label: "Security alerts", value: "security", description: "Important account security notifications" }),
            h(CheckboxListItem, { label: "Marketing", value: "marketing", description: "Tips, offers, and promotions" }),
            h(CheckboxListItem, {
                label: "Beta program",
                value: "beta",
                description: "Currently closed to new members",
                isDisabled: true
            })
        ] }));
  },
});
</script>
