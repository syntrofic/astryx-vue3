<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Text, VStack, useListFocus, useTypeahead} from '@syntrofic/core';

import {assignElement} from './hookRefs';
const COUNTRIES = [
    'Belgium',
    'Brazil',
    'Bulgaria',
    'Canada',
    'Chile',
    'Denmark',
    'Éire',
    'Finland',
];
export default defineComponent({
  name: "useTypeaheadHookUsage",
  setup() {
    const country = ref<string | null>(null);
    const setCountry = (next: string | null) => { country.value = next; };
    const { listRef, handleKeyDown, handleFocus, focusItem, getItems } = useListFocus({ itemSelector: 'button', hasRovingTabIndex: true });
    const typeahead = useTypeahead({
        getItemLabels: () => getItems().map(item => item.textContent),
        onMatch: focusItem,
        getCurrentIndex: () => getItems().findIndex(item => item === listRef.value?.ownerDocument.activeElement),
    });
    return () => (h(VStack, { gap: 3, hAlign: "start" }, { default: () => [
            h(VStack, {
                ref: assignElement(listRef),
                role: "group",
                "aria-label": "Country",
                hAlign: "start",
                onFocusin: handleFocus,
                onFocusout: (event: FocusEvent) => {
                    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
                        typeahead.reset();
                    }
                },
                onKeydown: (event: KeyboardEvent) => {
                    if (typeahead.onKeyDown(event)) {
                        event.preventDefault();
                    }
                    else {
                        handleKeyDown(event);
                    }
                }
            }, { default: () => [COUNTRIES.map(name => (h(Button, {
                        key: name,
                        label: name,
                        variant: "ghost",
                        "aria-pressed": country.value === name,
                        onClick: () => setCountry(name)
                    })))] }),
            h(Text, { type: "supporting" }, { default: () => [
                    "Selected: ",
                    country.value ?? 'none'
                ] })
        ] }));
  },
});
</script>
