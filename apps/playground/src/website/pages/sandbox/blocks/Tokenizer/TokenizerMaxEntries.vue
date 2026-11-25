<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Stack, Text, Tokenizer, type SearchSource, type SearchableItem} from '@syntrofic/core';

const skills: SearchableItem[] = [
    { id: '1', label: 'React' },
    { id: '2', label: 'TypeScript' },
    { id: '3', label: 'GraphQL' },
    { id: '4', label: 'Node.js' },
    { id: '5', label: 'Python' },
    { id: '6', label: 'Rust' },
    { id: '7', label: 'Go' },
    { id: '8', label: 'Swift' },
];
const skillSource: SearchSource = {
    search: (query: string) => skills.filter(s => s.label.toLowerCase().includes(query.toLowerCase())),
    bootstrap: () => skills,
};
const MAX_SKILLS = 3;
export default defineComponent({
  name: "TokenizerMaxEntries",
  setup() {
    const value = ref<SearchableItem[]>([skills[0]!, skills[1]!]);
    return () => (h("div", { style: { display: 'grid', gridTemplateColumns: 'minmax(0, 400px)' } }, [h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
                h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                        "Limited to ",
                        MAX_SKILLS,
                        "selections \u2014 ",
                        MAX_SKILLS - value.value.length,
                        ' ',
                        "remaining"
                    ] }),
                h(Tokenizer, {
                    label: "Top Skills",
                    placeholder: "Search skills...",
                    description: `Choose up to ${MAX_SKILLS} skills`,
                    searchSource: skillSource,
                    value: value.value,
                    onChange: (items: SearchableItem[]) => { value.value = items; },
                    maxEntries: MAX_SKILLS
                })
            ] })]));
  },
});
</script>
