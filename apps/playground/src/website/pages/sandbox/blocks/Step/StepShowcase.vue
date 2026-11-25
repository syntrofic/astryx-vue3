<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Step, Stepper, Text} from '@syntrofic/core';

export default defineComponent({
  name: "StepShowcase",
  setup() {
    // One Step, and every part it renders: the indicator, the label with its
    // optional marker and trailing slot, and the description beneath. A Step is
    // always wrapped in a Stepper — that is where it reads its progress from —
    // so a single Step in a single Stepper is the smallest complete example.
    return () => (h("div", { style: { width: "380px", maxWidth: '100%' } }, [h(Stepper, { activeStep: 1, orientation: "vertical" }, { default: () => [h(Step, {
                    step: 1,
                    label: "Connect a repository",
                    description: "Astryx reads your build settings from the default branch",
                    endContent: h(Text, { type: "supporting" }, { default: () => ["2 min"] }),
                    isOptional: true
                })] })]));
  },
});
</script>
