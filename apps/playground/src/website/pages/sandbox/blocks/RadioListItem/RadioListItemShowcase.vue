<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {RadioList, RadioListItem} from '@syntrofic/core';

export default defineComponent({
  name: "RadioListItemShowcase",
  setup() {
    const value = ref('standard');
    const setValue = (next: typeof value.value) => { value.value = next; };
    return () => (h(RadioList, { label: "Shipping method", value: value.value, onChange: setValue }, { default: () => [
            h(RadioListItem, { label: "Standard", value: "standard", description: "5\u20137 business days" }),
            h(RadioListItem, { label: "Express", value: "express", description: "2\u20133 business days" }),
            h(RadioListItem, { label: "Overnight", value: "overnight", description: "Next business day" }),
            h(RadioListItem, {
                label: "Same day",
                value: "sameday",
                description: "Not available in your area",
                isDisabled: true
            })
        ] }));
  },
});
</script>
