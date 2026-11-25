<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Badge, ChatComposer, ChatComposerDrawer, List, ListItem, Stack, Text} from '@syntrofic/core';

const options = [
    { key: 'A', label: 'Yes' },
    { key: 'B', label: 'Yes, and don\u2019t ask again for `git add` commands' },
    { key: 'C', label: 'No, and tell me what to do differently' },
];
export default defineComponent({
  name: "ChatComposerDrawerFeedback",
  setup() {
    const selected = ref<string | null>(null);
    const setSelected = (value: string | null) => { selected.value = value; };
    return () => (h(Stack, { direction: "vertical", width: 450, maxWidth: "100%" }, { default: () => [h(ChatComposer, { onSubmit: (submitted: string) => {
                    console.log('Submit:', submitted, '| Answer:', selected.value);
                }, drawer: h(ChatComposerDrawer, { count: 1, label: "User feedback requested" }, { default: () => [h(Stack, { direction: "vertical", gap: 1, width: "100%" }, { default: () => [h(List, null, { default: () => [
                                        h(ListItem, { label: h(Text, { weight: "bold" }, { default: () => ["Do you want to proceed?"] }) }),
                                        options.map(opt => (h(ListItem, {
                                            key: opt.key,
                                            label: opt.label,
                                            startContent: h(Badge, { variant: selected.value === opt.key ? 'info' : 'neutral', label: opt.key }),
                                            isSelected: selected.value === opt.key,
                                            onClick: () => setSelected(opt.key)
                                        })))
                                    ] })] })] }) })] }));
  },
});
</script>
