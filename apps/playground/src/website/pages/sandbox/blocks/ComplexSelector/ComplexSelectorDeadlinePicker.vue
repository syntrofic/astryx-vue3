<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, ComplexSelector, DateInput, RadioList, RadioListItem, TimeInput, VStack} from '@syntrofic/core';

type ISODate = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;
type ISOTime = string & {
    readonly __brand: 'ISOTimeString';
};
interface Deadline {
    preset: 'today' | 'next-week' | 'custom';
    date: ISODate;
    time: ISOTime;
}
const presetLabels: Record<Deadline['preset'], string> = {
    today: 'Today',
    'next-week': 'Next week',
    custom: 'Custom date',
};
function formatDeadline(value: Deadline) {
    if (value.preset === 'custom') {
        return `${value.date} at ${value.time}`;
    }
    return presetLabels[value.preset];
}
export default defineComponent({
  name: "ComplexSelectorDeadlinePicker",
  setup() {
    const value = ref<Deadline>({
        preset: 'today',
        date: '2026-04-06' as ISODate,
        time: '17:00' as ISOTime,
    });
    const setValue = (next: Deadline) => { value.value = next; };
    return () => (h(ComplexSelector, {
        label: "Deadline",
        description: "Choose a preset or set a custom date and time.",
        value: value.value,
        onChange: setValue,
        triggerLabel: formatDeadline(value.value),
        controlStyle: { width: "320px" },
        children: (selectedValue: Deadline, onChange: (value: Deadline) => void, close: () => void) => {
            const set = (patch: Partial<Deadline>) => onChange({ ...selectedValue, ...patch });
            return (h(VStack, { gap: 4, style: { width: "320px" } }, { default: () => [
                    h(RadioList, { label: "When is it due?", value: selectedValue.preset, onChange: (preset: string) => set({ preset: preset as Deadline['preset'] }) }, { default: () => [
                            h(RadioListItem, { label: "Today", value: "today" }),
                            h(RadioListItem, { label: "Next week", value: "next-week" }),
                            h(RadioListItem, { label: "Custom date", value: "custom" })
                        ] }),
                    selectedValue.preset === 'custom' && (h(VStack, { gap: 3 }, { default: () => [
                            h(DateInput, { label: "Date", value: selectedValue.date, onChange: (date: ISODate | undefined) => date && set({ date }) }),
                            h(TimeInput, { label: "Time", value: selectedValue.time, onChange: (time: ISOTime | undefined) => time && set({ time }) })
                        ] })),
                    h(Button, { label: "Apply", variant: "primary", onClick: close })
                ] }));
        }
    }));
  },
});
</script>
