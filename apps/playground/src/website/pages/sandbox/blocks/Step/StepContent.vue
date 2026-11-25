<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Step, Stepper, TextInput, VStack, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "StepContent",
  setup() {
    const showToast = useToast();
    // Anything passed as children renders below the description, indented to line
    // up with the label rather than the indicator. In a full flow you would gate
    // this on the step being active; here it is a single Step so the slot is
    // always shown.
    return () => (h("div", { style: { width: "400px", maxWidth: '100%' } }, [h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 1, label: "Billing address", description: "Used for invoices and tax calculation" }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                                h(TextInput, { label: "Street", placeholder: "1 Hacker Way", value: "" }),
                                h(TextInput, { label: "City", placeholder: "Menlo Park", value: "" }),
                                h("div", null, [h(Button, { label: "Save address", variant: "primary", onClick: () => showToast({ body: 'Demo: the billing address would save here' }) })])
                            ] })] })] })]));
  },
});
</script>
