<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, InputGroup, Selector, SelectorOption, Stack, useToast, type SelectorOptionData} from '@syntrofic/core';

import { LockIcon, GlobeIcon } from '../../../../../templates/shared/templateIcons';
const VISIBILITY = [
    {
        value: 'private',
        label: 'Private',
        icon: LockIcon,
        description: 'Only members can access this space and its content.',
    },
    {
        value: 'public',
        label: 'Public',
        icon: GlobeIcon,
        description: 'Anyone at the company can find and join this space.',
    },
];
export default defineComponent({
  name: "SelectorOptionDescriptions",
  setup() {
    const showToast = useToast();
    const condensed = ref<string | null | undefined>('private');
    const full = ref<string | null | undefined>('private');
    const grouped = ref<string | null | undefined>('private');
    return () => (h(Stack, { direction: "vertical", gap: 6 }, { default: () => [
            h(Selector, {
                controlStyle: { width: "320px" },
                label: "Visibility",
                description: "Default trigger: one line at the size token.",
                options: VISIBILITY,
                value: condensed.value,
                onChange: (next: string | null) => { condensed.value = next; }
            }),
            h(Selector, {
                controlStyle: { width: "320px" },
                label: "Visibility",
                description: "A stacked SelectorOption: the description gets its own line, and the trigger grows by exactly one line.",
                options: VISIBILITY,
                value: full.value,
                onChange: (next: string | null) => { full.value = next; },
                renderValue: (option: SelectorOptionData) => (h(SelectorOption, { icon: option.icon, label: option.label ?? option.value, description: option.description }))
            }),
            h(InputGroup, { label: "Visibility" }, { default: () => [
                    h(Selector, {
                        label: "Visibility",
                        isLabelHidden: true,
                        options: VISIBILITY,
                        value: grouped.value,
                        onChange: (next: string | null) => { grouped.value = next; },
                        renderValue: (option: SelectorOptionData) => (h(SelectorOption, { icon: option.icon, label: option.label ?? option.value, description: option.description }))
                    }),
                    h(Button, { onClick: () => showToast({ body: 'Demo: your choice would be saved here' }), label: "Save" })
                ] })
        ] }));
  },
});
</script>
