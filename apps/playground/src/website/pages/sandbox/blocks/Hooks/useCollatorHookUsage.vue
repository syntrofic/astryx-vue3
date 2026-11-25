<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Card, InternationalizationProvider, List, ListItem, SegmentedControl, SegmentedControlItem, VStack, useCollator} from '@syntrofic/core';

type Locale = 'en' | 'sv-SE';
const PEOPLE = ['Zoë', 'emma', 'Örjan', 'Ana', 'Émile', 'oscar', 'Åsa'];
const PeopleList = defineComponent({setup() {
    const collator = useCollator();
    return () => {
    const sorted = [...PEOPLE].sort(collator.value.compare);
    return (h(List, { density: "compact", hasDividers: true }, { default: () => [sorted.map(name => (h(ListItem, { key: name, label: name })))] }));
    };
}});
export default defineComponent({
  name: "useCollatorHookUsage",
  setup() {
    const locale = ref<Locale>('en');
    const setLocale = (next: Locale) => { locale.value = next; };
    return () => (h(InternationalizationProvider, { locale: locale.value }, { default: () => [h(Card, { width: 320, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                            h(SegmentedControl, {
                                label: "Sort order",
                                value: locale.value,
                                onChange: (nextLocale: string) => setLocale(nextLocale as Locale),
                                size: "sm"
                            }, { default: () => [
                                    h(SegmentedControlItem, { value: "en", label: "English" }),
                                    h(SegmentedControlItem, { value: "sv-SE", label: "Swedish" })
                                ] }),
                            h(PeopleList, null)
                        ] })] })] }));
  },
});
</script>
