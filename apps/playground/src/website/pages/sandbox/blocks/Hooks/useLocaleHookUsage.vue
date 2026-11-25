<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Card, HStack, InternationalizationProvider, SegmentedControl, SegmentedControlItem, Text, VStack, useLocale} from '@syntrofic/core';

type Locale = 'en' | 'de-DE';
const ISSUED_ON = new Date(2026, 10, 2);
const AMOUNT_DUE = 1234.5;
const InvoiceSummary = defineComponent({setup() {
    const locale = useLocale();
    return () => {
    const issuedOn = new Intl.DateTimeFormat(locale.value, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(ISSUED_ON);
    const amountDue = new Intl.NumberFormat(locale.value, {
        style: 'currency',
        currency: 'USD',
    }).format(AMOUNT_DUE);
    return (h(VStack, { gap: 1 }, { default: () => [
            h(HStack, { justify: "between" }, { default: () => [
                    h(Text, { type: "body", color: "secondary" }, { default: () => ["Issued"] }),
                    h(Text, { type: "body" }, { default: () => [issuedOn] })
                ] }),
            h(HStack, { justify: "between" }, { default: () => [
                    h(Text, { type: "body", color: "secondary" }, { default: () => ["Amount due"] }),
                    h(Text, { type: "body", weight: "bold" }, { default: () => [amountDue] })
                ] })
        ] }));
    };
}});
export default defineComponent({
  name: "useLocaleHookUsage",
  setup() {
    const locale = ref<Locale>('en');
    const setLocale = (next: Locale) => { locale.value = next; };
    return () => (h(InternationalizationProvider, { locale: locale.value }, { default: () => [h(Card, { width: 320, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                            h(SegmentedControl, {
                                label: "Language",
                                value: locale.value,
                                onChange: (nextLocale: string) => setLocale(nextLocale as Locale),
                                size: "sm"
                            }, { default: () => [
                                    h(SegmentedControlItem, { value: "en", label: "English" }),
                                    h(SegmentedControlItem, { value: "de-DE", label: "German" })
                                ] }),
                            h(InvoiceSummary, null)
                        ] })] })] }));
  },
});
</script>
