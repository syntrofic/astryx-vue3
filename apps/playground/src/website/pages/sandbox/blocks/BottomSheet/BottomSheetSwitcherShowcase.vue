<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, CheckboxList, CheckboxListItem, Divider, HStack, Heading, RadioList, RadioListItem, Section, Text, VStack} from '@syntrofic/core';

type NotificationSheetHeight = 'hug' | 'capped';
/**
 * Each step is a standalone sheet. Closing the open step and opening the
 * next one in the same update (one `step` state value) replaces it in place.
 */
interface StepSheetProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    hasScrim: boolean;
    height: NotificationSheetHeight;
}
interface NotificationOverviewSheetProps extends StepSheetProps {
    onCancel: () => void;
    onContinue: () => void;
}
interface NotificationFrequencySheetProps extends StepSheetProps {
    onBack: () => void;
    onContinue: () => void;
}
interface NotificationChannelsSheetProps extends StepSheetProps {
    onBack: () => void;
    onFinish: () => void;
}
type Step = 'overview' | 'frequency' | 'channels' | null;
export default defineComponent({
  name: "BottomSheetSwitcherShowcase",
  setup() {
    const height = 'hug' as const;
    const hasScrim = true;
    // One state value names the open step. Moving on closes one sheet and
    // opens the next in the same update, which replaces it in place.
    const frequency = ref('daily');
    const setFrequency = (value: typeof frequency.value) => { frequency.value = value; };
    const email = ref(true);
    const setEmail = (value: typeof email.value) => { email.value = value; };
    const pushNotifications = ref(true);
    const setPushNotifications = (value: typeof pushNotifications.value) => { pushNotifications.value = value; };
    const textMessages = ref(false);
    const setTextMessages = (value: typeof textMessages.value) => { textMessages.value = value; };
    const step = ref<Step>(null);
    const setStep = (value: Step) => { step.value = value; };
    function NotificationOverviewSheet({ isOpen, onOpenChange, hasScrim, height, onCancel, onContinue, }: NotificationOverviewSheetProps) {
        return (h(BottomSheet, {
            isOpen: isOpen,
            onOpenChange: onOpenChange,
            hasScrim: hasScrim,
            label: "Set up notifications",
            height: height
        }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(VStack, { gap: 1 }, { default: () => [
                                        h(Heading, { level: 3 }, { default: () => ["Set up notifications"] }),
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Step 1 of 3"] })
                                    ] }),
                                h(Divider, null),
                                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Stay informed about activity that matters without checking back throughout the day."] }),
                                h(VStack, { gap: 3 }, { default: () => [
                                        h(VStack, { gap: 1 }, { default: () => [
                                                h(Text, { type: "label" }, { default: () => ["Important activity"] }),
                                                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Know when someone mentions you or needs your attention."] })
                                            ] }),
                                        h(VStack, { gap: 1 }, { default: () => [
                                                h(Text, { type: "label" }, { default: () => ["Timely reminders"] }),
                                                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Get a reminder before work reaches its due date."] })
                                            ] }),
                                        h(VStack, { gap: 1 }, { default: () => [
                                                h(Text, { type: "label" }, { default: () => ["Useful summaries"] }),
                                                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Catch up on anything you may have missed."] })
                                            ] })
                                    ] }),
                                h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                        h(Button, { label: "Cancel", variant: "secondary", onClick: onCancel }),
                                        h(Button, { label: "Continue", onClick: onContinue })
                                    ] })
                            ] })] })] }));
    }
    function NotificationFrequencySheet({ isOpen, onOpenChange, hasScrim, height, onBack, onContinue, }: NotificationFrequencySheetProps) {
        return (h(BottomSheet, {
            isOpen: isOpen,
            onOpenChange: onOpenChange,
            hasScrim: hasScrim,
            label: "Notification frequency",
            height: height
        }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(VStack, { gap: 1 }, { default: () => [
                                        h(Heading, { level: 3 }, { default: () => ["How often?"] }),
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Step 2 of 3"] })
                                    ] }),
                                h(Divider, null),
                                h(RadioList, {
                                    label: "Notification frequency",
                                    isLabelHidden: true,
                                    value: frequency.value,
                                    onChange: setFrequency
                                }, { default: () => [
                                        h(RadioListItem, { label: "Immediately", value: "immediately" }),
                                        h(RadioListItem, { label: "Daily", value: "daily" }),
                                        h(RadioListItem, { label: "Weekly", value: "weekly" })
                                    ] }),
                                h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                        h(Button, { label: "Back", variant: "secondary", onClick: onBack }),
                                        h(Button, { label: "Continue", onClick: onContinue })
                                    ] })
                            ] })] })] }));
    }
    function NotificationChannelsSheet({ isOpen, onOpenChange, hasScrim, height, onBack, onFinish, }: NotificationChannelsSheetProps) {
        return (h(BottomSheet, {
            isOpen: isOpen,
            onOpenChange: onOpenChange,
            hasScrim: hasScrim,
            label: "Notification channels",
            height: height
        }, { default: () => [h(Section, { padding: 4 }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                                h(VStack, { gap: 1 }, { default: () => [
                                        h(Heading, { level: 3 }, { default: () => ["Where should we notify you?"] }),
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Step 3 of 3"] })
                                    ] }),
                                h(Divider, null),
                                h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Choose any combination. You can change these preferences later."] }),
                                h(CheckboxList, { label: "Notification channels", isLabelHidden: true }, { default: () => [
                                        h(CheckboxListItem, { label: "Email", isChecked: email.value, onCheck: setEmail }),
                                        h(CheckboxListItem, { label: "Push notifications", isChecked: pushNotifications.value, onCheck: setPushNotifications }),
                                        h(CheckboxListItem, { label: "Text messages", isChecked: textMessages.value, onCheck: setTextMessages })
                                    ] }),
                                h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                                        h(Button, { label: "Back", variant: "secondary", onClick: onBack }),
                                        h(Button, { label: "Finish", onClick: onFinish })
                                    ] })
                            ] })] })] }));
    }
    const stepProps = (id: Step) => ({
        isOpen: step.value === id,
        onOpenChange: (isOpen: boolean) => {
            // Clear the step only if it is still the open one: a step that closes
            // because the person moved on must not undo the move.
            if (!isOpen) {
                if (step.value === id)
                    setStep(null);
            }
        },
        hasScrim,
        height,
    });
    return () => (h(Fragment, null, [
        h(Button, { label: "Set up notifications", onClick: () => setStep('overview') }),
        NotificationOverviewSheet({ ...stepProps('overview'), onCancel: () => setStep(null), onContinue: () => setStep('frequency') }),
        NotificationFrequencySheet({ ...stepProps('frequency'), onBack: () => setStep('overview'), onContinue: () => setStep('channels') }),
        NotificationChannelsSheet({ ...stepProps('channels'), onBack: () => setStep('frequency'), onFinish: () => setStep(null) })
    ]));
  },
});
</script>
