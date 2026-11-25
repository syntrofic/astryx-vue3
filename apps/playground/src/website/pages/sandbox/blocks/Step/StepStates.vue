<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Step, Stepper, Text} from '@syntrofic/core';

export default defineComponent({
  name: "StepStates",
  setup() {
    // A Step holds no state of its own — it compares its `step` index against the
    // Stepper's `activeStep`. Each state below is therefore one Step in its own
    // Stepper, with activeStep placed on one side of it or the other.
    return () => (h(HStack, { wrap: "wrap", gap: 8 }, { default: () => [
            h("div", { style: { width: "220px" } }, [
                h(Text, { type: "label" }, { default: () => ["Completed"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email" })] })
            ]),
            h("div", { style: { width: "220px" } }, [
                h(Text, { type: "label" }, { default: () => ["Current"] }),
                h(Stepper, { activeStep: 0, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email" })] })
            ]),
            h("div", { style: { width: "220px" } }, [
                h(Text, { type: "label" }, { default: () => ["Upcoming"] }),
                h(Stepper, { activeStep: 0, orientation: "vertical" }, { default: () => [h(Step, { step: 1, label: "Add a payment method" })] })
            ]),
            h("div", { style: { width: "220px" } }, [
                h(Text, { type: "label" }, { default: () => ["Disabled"] }),
                h(Stepper, { activeStep: 0, orientation: "vertical", onStepClick: () => { } }, { default: () => [h(Step, { step: 1, label: "Add a payment method", isDisabled: true })] })
            ]),
            h("div", { style: { width: "220px" } }, [
                h(Text, { type: "label" }, { default: () => ["Completed, with a status"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email", status: "warning" })] })
            ])
        ] }));
  },
});
</script>
