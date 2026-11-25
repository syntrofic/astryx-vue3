<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, Spinner, Step, Stepper, Text} from '@syntrofic/core';

export default defineComponent({
  name: "StepIndicator",
  setup() {
    // The first four steps are all completed — same progress, so the indicator
    // prop is the only difference between them. `auto` is the one that reacts to
    // progress: a numbered badge until the step is reached, then a check. The
    // last step is in progress instead, because the node it passes to `indicator`
    // is a spinner and a spinner only makes sense on work that is running.
    return () => (h(HStack, { wrap: "wrap", gap: 6 }, { default: () => [
            h("div", { style: { width: "190px" } }, [
                h(Text, { type: "label" }, { default: () => ["auto (default)"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email" })] })
            ]),
            h("div", { style: { width: "190px" } }, [
                h(Text, { type: "label" }, { default: () => ["number"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email", indicator: "number" })] })
            ]),
            h("div", { style: { width: "190px" } }, [
                h(Text, { type: "label" }, { default: () => ["Custom node"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email", indicator: h(Icon, { icon: "wrench", size: "sm" }) })] })
            ]),
            h("div", { style: { width: "190px" } }, [
                h(Text, { type: "label" }, { default: () => ["none"] }),
                h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email", indicator: "none" })] })
            ]),
            h("div", { style: { width: "190px" } }, [
                h(Text, { type: "label" }, { default: () => ["Spinner (in progress)"] }),
                h(Stepper, { activeStep: 0, orientation: "vertical" }, { default: () => [h(Step, { step: 0, label: "Verify email", indicator: h(Spinner, { size: "md", shade: "inherit" }) })] })
            ])
        ] }));
  },
});
</script>
