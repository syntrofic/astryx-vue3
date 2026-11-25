<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {InternationalizationProvider, Selector, VStack} from '@syntrofic/core';

const regions = [
    { value: 'americas', label: 'Americas' },
    { value: 'emea', label: 'EMEA' },
    { value: 'apac', label: 'APAC' },
];
const currencies = [
    { value: 'usd', label: 'US dollar' },
    { value: 'eur', label: 'Euro' },
    { value: 'jpy', label: 'Japanese yen' },
];
export default defineComponent({
  name: "InternationalizationProvider02Overrides",
  setup() {
    const region = ref<string | null>(null);
    const setRegion = (next: string | null) => { region.value = next; };
    const currency = ref<string | null>(null);
    const setCurrency = (next: string | null) => { currency.value = next; };
    // In an app, render one provider at the root. Its overrides then apply to
    // every Selector below it.
    return () => (h(InternationalizationProvider, { locale: "en", overrides: {
            en: {
                '@astryx.selector.placeholder': 'Choose...',
            },
        } }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                    h(Selector, {
                        width: 300,
                        label: "Billing region",
                        options: regions,
                        value: region.value,
                        onChange: setRegion,
                        hasClear: true
                    }),
                    h(Selector, {
                        width: 300,
                        label: "Currency",
                        placeholder: "Pick a currency",
                        options: currencies,
                        value: currency.value,
                        onChange: setCurrency,
                        hasClear: true
                    })
                ] })] }));
  },
});
</script>
