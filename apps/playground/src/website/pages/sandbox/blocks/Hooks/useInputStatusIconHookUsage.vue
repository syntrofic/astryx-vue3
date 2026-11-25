<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref, useId, type PropType} from 'vue';
import {Card, Field, SegmentedControl, SegmentedControlItem, Text, VStack, inputStatusBorderStyles, inputWrapperStyles, useInputStatusIcon, type FieldStatusPlacement, type InputStatus} from '@syntrofic/core';

const VALID_CODE = 'SAVE20';
const styles = {
    field: {
        paddingInline: "var(--spacing-3)",
    },
    input: {
        flexGrow: 1,
        minWidth: "0px",
        borderWidth: "0px",
        backgroundColor: 'transparent',
        color: "var(--color-text-primary)",
        font: 'inherit',
        outline: 'none',
    },
} as const;
const CouponField = defineComponent({
  props: {statusVariant: {type: String as PropType<FieldStatusPlacement>, required: true}},
  setup(props) {
    const code = ref('SAVE10');
    const setCode = (next: typeof code.value) => { code.value = next; };
    const inputId = useId();
    const messageId = useId();
    const currentStatus = computed<InputStatus | undefined>(() => code.value === ''
        ? undefined
        : code.value.toUpperCase() === VALID_CODE
            ? { type: 'success', message: 'Code applied: 20% off.' }
            : { type: 'error', message: 'This code is not valid.' });
    // The hook decides what the field shows for this status and variant, and
    // returns the id of its tooltip only when that tooltip is in the DOM.
    const { statusIcon, describedBy } = useInputStatusIcon(() => ({
        status: currentStatus.value,
        statusVariant: props.statusVariant,
    }));
    return () => {
    const status = currentStatus.value;
    // `attached` and `detached` carry the text in a message box under the field;
    // `tooltip` carries it in the hook's tooltip instead.
    const hasMessageBox = props.statusVariant !== 'tooltip' && !!status && !!status.message;
    const ariaDescribedBy = [hasMessageBox ? messageId : null, describedBy.value].filter(Boolean).join(' ') ||
        undefined;
    return (h(Field, {
        label: "Coupon code",
        isLabelHidden: true,
        inputID: inputId,
        status: status && { ...status, messageID: messageId },
        statusVariant: props.statusVariant
    }, { default: () => [h("div", { class: [inputWrapperStyles.base, inputWrapperStyles.textField, status && inputStatusBorderStyles[status.type]], style: styles.field }, [
                h("input", {
                    id: inputId,
                    type: "text",
                    "aria-invalid": status?.type === 'error' || undefined,
                    "aria-describedby": ariaDescribedBy,
                    placeholder: "Enter a coupon code",
                    value: code.value,
                    onInput: (e: Event) => setCode((e.target as HTMLInputElement).value),
                    style: styles.input
                }),
                statusIcon.value
            ])] }));
    };
  },
});
export default defineComponent({
  name: "useInputStatusIconHookUsage",
  setup() {
    const statusVariant = ref<FieldStatusPlacement>('attached');
    const setStatusVariant = (next: FieldStatusPlacement) => { statusVariant.value = next; };
    return () => (h(Card, { width: 360, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(SegmentedControl, {
                        label: "Status variant",
                        value: statusVariant.value,
                        onChange: (next: string) => setStatusVariant(next as FieldStatusPlacement),
                        size: "sm"
                    }, { default: () => [
                            h(SegmentedControlItem, { value: "attached", label: "Attached" }),
                            h(SegmentedControlItem, { value: "detached", label: "Detached" }),
                            h(SegmentedControlItem, { value: "tooltip", label: "Tooltip" })
                        ] }),
                    h(CouponField, { statusVariant: statusVariant.value }),
                    h(Text, { type: "supporting" }, { default: () => [
                            "Type ",
                            VALID_CODE,
                            " to see the success status."
                        ] })
                ] })] }));
  },
});
</script>
