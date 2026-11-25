<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, HStack, Heading, Section, Text, VStack} from '@syntrofic/core';

type Step = 'review' | 'confirm' | null;
export default defineComponent({
  name: "BottomSheetSwitcherReviewFlow",
  setup() {
    // One state value names the open step; Continue and Back close one sheet
    // and open the other in the same update, which replaces it in place.
    const step = ref<Step>(null);
    const setStep = (value: Step) => { step.value = value; };
    // Clear the step only if it is still the open one: a step that closes
    // because the person moved on must not undo the move.
    const close = (own: Step) => (isOpen: boolean) => {
        if (!isOpen) {
            if (step.value === own) setStep(null);
        }
    };
    return () => (h(Fragment, null, [
        h(Button, { label: "Review settings", onClick: () => setStep('review') }),
        h(BottomSheet, {
            isOpen: step.value === 'review',
            onOpenChange: close('review'),
            label: "Review notification settings",
            height: "hug",
            purpose: "form"
        }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(VStack, { gap: 1 }, { default: () => [
                                        h(Heading, { level: 3 }, { default: () => ["Review settings"] }),
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Daily summaries will be sent by email."] })
                                    ] }),
                                h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                        h(Button, { label: "Cancel", variant: "secondary", onClick: () => setStep(null) }),
                                        h(Button, { label: "Continue", onClick: () => setStep('confirm') })
                                    ] })
                            ] })] })] }),
        h(BottomSheet, {
            isOpen: step.value === 'confirm',
            onOpenChange: close('confirm'),
            label: "Confirm settings",
            height: "hug"
        }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(VStack, { gap: 1 }, { default: () => [
                                        h(Heading, { level: 3 }, { default: () => ["Confirm settings"] }),
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Your notification settings are ready to save."] })
                                    ] }),
                                h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                        h(Button, { label: "Back", variant: "secondary", onClick: () => setStep('review') }),
                                        h(Button, { label: "Save", onClick: () => setStep(null) })
                                    ] })
                            ] })] })] })
    ]));
  },
});
</script>
