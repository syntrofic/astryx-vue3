<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref} from 'vue';
import {Button, Card, Collapsible, CollapsibleGroup, Stack, Text} from '@syntrofic/core';

/**
 * Controlled: the parent owns which section is open, so something other than
 * a click can move it — a URL parameter, a validation failure jumping to the
 * offending step, or the buttons here.
 *
 * `onChange` gives back the whole open value, `string` for type="single" and
 * `string[]` for type="multiple".
 */
const STEPS = ['profile', 'security', 'billing'] as const;
type Step = (typeof STEPS)[number];
export default defineComponent({
  name: "CollapsibleControlledAccordion",
  setup() {
    const open = ref<Step>('profile');
    const setOpen = (value: Step) => { open.value = value; };
    const index = computed(() => STEPS.indexOf(open.value));
    const handleOpenChange = (value: string | string[]) => {
        if (typeof value === 'string' && STEPS.includes(value as Step)) {
            setOpen(value as Step);
        }
    };
    return () => (h(Stack, { gap: 3, maxWidth: 440 }, { default: () => [
            h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [
                    h(Button, {
                        label: "Previous",
                        variant: "secondary",
                        size: "sm",
                        isDisabled: index.value <= 0,
                        onClick: () => setOpen(STEPS[Math.max(0, index.value - 1)])
                    }),
                    h(Button, {
                        label: "Next",
                        variant: "secondary",
                        size: "sm",
                        isDisabled: index.value >= STEPS.length - 1,
                        onClick: () => setOpen(STEPS[Math.min(STEPS.length - 1, index.value + 1)])
                    }),
                    h(Text, { type: "supporting" }, { default: () => [
                            "Step ",
                            index.value + 1,
                            " of ",
                            STEPS.length
                        ] })
                ] }),
            h(CollapsibleGroup, { type: "single", value: open.value, onChange: handleOpenChange }, { default: () => [h(Stack, { gap: 2 }, { default: () => [
                            h(Card, null, { default: () => [h(Collapsible, { trigger: "Profile", value: "profile" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Name, email, and photo. Changes save as you type; the email address needs confirmation from the new inbox before it takes effect."] })] })] }),
                            h(Card, null, { default: () => [h(Collapsible, { trigger: "Security", value: "security" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Two-factor authentication, active sessions, and recent login history. Signing out of a session revokes its token immediately."] })] })] }),
                            h(Card, null, { default: () => [h(Collapsible, { trigger: "Billing", value: "billing" }, { default: () => [h(Text, { type: "body", color: "secondary" }, { default: () => ["Invoices, payment method, and plan. Invoices stay downloadable for seven years, including after a downgrade."] })] })] })
                        ] })] })
        ] }));
  },
});
</script>
