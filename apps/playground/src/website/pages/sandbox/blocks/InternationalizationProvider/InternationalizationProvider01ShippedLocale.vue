<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {InternationalizationProvider, SegmentedControl, SegmentedControlItem, Selector, Stack} from '@syntrofic/core';

import frFR from '@syntrofic/core/locales/fr-FR.generated.js';
type Locale = 'en' | 'fr-FR';
export default defineComponent({
  name: "InternationalizationProvider01ShippedLocale",
  setup() {
    const locale = ref<Locale>('en');
    const setLocale = (next: Locale) => { locale.value = next; };
    const value = ref<string | null>(null);
    const setValue = (next: string | null) => { value.value = next; };
    return () => (h(InternationalizationProvider, { locale: locale.value, messages: { 'fr-FR': frFR } }, { default: () => [h(Stack, { direction: "vertical", gap: 4, hAlign: "center" }, { default: () => [
                    h(SegmentedControl, {
                        label: "Language",
                        value: locale.value,
                        onChange: (nextLocale: string | null) => setLocale(nextLocale as Locale),
                        size: "sm"
                    }, { default: () => [
                            h(SegmentedControlItem, { value: "en", label: "EN" }),
                            h(SegmentedControlItem, { value: "fr-FR", label: "FR" })
                        ] }),
                    h(Selector, {
                        controlStyle: { width: "300px" },
                        label: "Billing region",
                        options: [
                            { value: 'americas', label: 'Americas' },
                            { value: 'emea', label: 'EMEA' },
                            { value: 'apac', label: 'APAC' },
                        ],
                        value: value.value,
                        onChange: setValue,
                        hasClear: true
                    })
                ] })] }));
  },
});
</script>
