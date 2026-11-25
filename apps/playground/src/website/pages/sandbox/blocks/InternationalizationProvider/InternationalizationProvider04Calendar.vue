<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Calendar, DateInput, InternationalizationProvider, SegmentedControl, SegmentedControlItem, Text, VStack, type ISODateString} from '@syntrofic/core';

type CalendarSystem = 'gregory' | 'japanese' | 'buddhist';
export default defineComponent({
  name: "InternationalizationProvider04Calendar",
  setup() {
    const calendar = ref<CalendarSystem>('japanese');
    const setCalendar = (next: CalendarSystem) => { calendar.value = next; };
    const value = ref<ISODateString | undefined>('2026-10-30');
    const setValue = (next: ISODateString | undefined) => { value.value = next; };
    return () => (h(InternationalizationProvider, { locale: "en", calendar: calendar.value }, { default: () => [h(VStack, { gap: 4, hAlign: "center" }, { default: () => [
                    h(SegmentedControl, {
                        label: "Calendar",
                        value: calendar.value,
                        onChange: (next: string | null) => setCalendar(next as CalendarSystem),
                        size: "sm"
                    }, { default: () => [
                            h(SegmentedControlItem, { value: "gregory", label: "Gregorian" }),
                            h(SegmentedControlItem, { value: "japanese", label: "Japanese" }),
                            h(SegmentedControlItem, { value: "buddhist", label: "Buddhist" })
                        ] }),
                    h(DateInput, {
                        label: "Start date",
                        value: value.value,
                        onChange: setValue,
                        controlStyle: { width: "300px" }
                    }),
                    h(Calendar, { value: value.value ?? null, onChange: setValue }),
                    h(Text, { type: "supporting", color: "secondary" }, { default: () => [value.value ? `Value: ${value.value}` : 'No date'] })
                ] })] }));
  },
});
</script>
