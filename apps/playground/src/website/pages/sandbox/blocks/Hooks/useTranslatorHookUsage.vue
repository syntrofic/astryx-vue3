<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, HStack, InternationalizationProvider, List, ListItem, SegmentedControl, SegmentedControlItem, Text, VStack, useTranslator, type MessagesByLocale} from '@syntrofic/core';

type Locale = 'en' | 'fr';
const MESSAGES: MessagesByLocale = {
    en: {
        '@myapp.invoices.loadMore': { defaultMessage: 'Load more' },
        '@myapp.invoices.showing': {
            defaultMessage: 'Showing {shown, number} of {total, number}',
        },
    },
    fr: {
        '@myapp.invoices.loadMore': { defaultMessage: 'Charger plus' },
        '@myapp.invoices.showing': {
            defaultMessage: '{shown, number} sur {total, number} affichées',
        },
    },
};
const INVOICES = Array.from({ length: 9 }, (_, index) => `INV-${1001 + index}`);
const PAGE_SIZE = 3;
const InvoiceList = defineComponent({setup() {
    const translate = useTranslator();
    const shownCount = ref(PAGE_SIZE);
    const setShownCount = (next: typeof shownCount.value) => { shownCount.value = next; };
    const total = INVOICES.length;
    return () => (h(VStack, { gap: 3 }, { default: () => [
            h(List, { density: "compact", hasDividers: true }, { default: () => [INVOICES.slice(0, shownCount.value).map(invoice => (h(ListItem, { key: invoice, label: invoice })))] }),
            h(HStack, { gap: 2, hAlign: "between", vAlign: "center" }, { default: () => [
                    h(Text, { type: "supporting" }, { default: () => [translate('@myapp.invoices.showing', { shown: shownCount.value, total })] }),
                    h(Button, {
                        label: translate('@myapp.invoices.loadMore'),
                        size: "sm",
                        isDisabled: shownCount.value >= total,
                        onClick: () => setShownCount(shownCount.value + PAGE_SIZE)
                    })
                ] })
        ] }));
}});
export default defineComponent({
  name: "useTranslatorHookUsage",
  setup() {
    const locale = ref<Locale>('en');
    const setLocale = (next: Locale) => { locale.value = next; };
    return () => (h(InternationalizationProvider, { locale: locale.value, messages: MESSAGES }, { default: () => [h(Card, { width: 360, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                            h(SegmentedControl, {
                                label: "Language",
                                value: locale.value,
                                onChange: (nextLocale: string) => setLocale(nextLocale as Locale),
                                size: "sm"
                            }, { default: () => [
                                    h(SegmentedControlItem, { value: "en", label: "English" }),
                                    h(SegmentedControlItem, { value: "fr", label: "Fran\u00E7ais" })
                                ] }),
                            h(InvoiceList, null)
                        ] })] })] }));
  },
});
</script>
