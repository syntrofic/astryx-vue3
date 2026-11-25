<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, onBeforeUnmount, ref} from 'vue';
import {Card, List, ListItem, Text, TextInput, VStack, useAnnounce} from '@syntrofic/core';

const PRODUCTS = [
    'Desk lamp',
    'Desk organizer',
    'Standing desk',
    'Office chair',
    'Chair mat',
    'Monitor arm',
    'Monitor stand',
    'Keyboard tray',
];
const ANNOUNCE_DELAY_MS = 500;
function filterProducts(query: string): string[] {
    const needle = query.value.trim().toLowerCase();
    return PRODUCTS.filter(product => product.toLowerCase().includes(needle));
}
export default defineComponent({
  name: "useAnnounceHookUsage",
  setup() {
    const announce = useAnnounce({ hasReplace: true });
    const query = ref('');
    const setQuery = (next: typeof query.value) => { query.value = next; };
    const timerRef = ref<ReturnType<typeof setTimeout> | null | null>(null);
    const handleChange = (value: string) => {
        setQuery(value);
        if (timerRef.value != null) {
            clearTimeout(timerRef.value);
            timerRef.value = null;
        }
        if (value === '') {
            return;
        }
        const nextCount = filterProducts(value).length;
        timerRef.value = setTimeout(() => {
            timerRef.value = null;
            announce(nextCount === 0
                ? 'No results'
                : `${nextCount} ${nextCount === 1 ? 'result' : 'results'}`);
        }, ANNOUNCE_DELAY_MS);
    };
    // A count still pending at unmount would be spoken for a filter that is gone.
    onBeforeUnmount(() => {
        if (timerRef.value != null) {
            clearTimeout(timerRef.value);
        }
    });
    return () => {
    const matches = filterProducts(query.value);
    const count = matches.length;
    return (h(Card, { width: 360, padding: 4 }, { default: () => [h(VStack, { gap: 3 }, { default: () => [
                    h(TextInput, {
                        label: "Filter products",
                        value: query.value,
                        onChange: handleChange,
                        hasClear: true
                    }),
                    count === 0 ? (h(Text, { type: "body", color: "secondary" }, { default: () => ["No results"] })) : (h(List, { density: "compact" }, { default: () => [matches.map(product => (h(ListItem, { key: product, label: product })))] }))
                ] })] }));
    };
  },
});
</script>
