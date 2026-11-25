<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {ChatComposer, ChatComposerInput, Stack, Text, createStaticSource, type ChatComposerTrigger, type SearchableItem} from '@syntrofic/core';

const USERS: SearchableItem[] = [
    { id: 'cindy', label: 'Cindy Zhang' },
    { id: 'alex', label: 'Alex Johnson' },
    { id: 'sam', label: 'Sam Rivera' },
    { id: 'jordan', label: 'Jordan Lee' },
];
const COMMANDS: SearchableItem[] = [
    { id: 'summarize', label: 'summarize' },
    { id: 'translate', label: 'translate' },
    { id: 'search', label: 'search' },
    { id: 'code', label: 'code' },
];
const userSource = createStaticSource(USERS);
const commandSource = createStaticSource(COMMANDS);
export default defineComponent({
  name: "ChatComposerInputMultipleTriggers",
  setup() {
    const value = ref('');
    const setValue = (next: string) => { value.value = next; };
    const mentionTrigger: ChatComposerTrigger = {
        character: '@',
        searchSource: userSource,
        onSelect: item => ({
            value: `@${item.id}`,
            label: item.label,
            variant: 'blue' as const,
        }),
    };
    const commandTrigger: ChatComposerTrigger = {
        character: '/',
        searchSource: commandSource,
        onSelect: item => ({
            value: `/${item.label}`,
            label: `/${item.label}`,
            variant: 'yellow' as const,
        }),
    };
    return () => (h(Stack, {
        direction: "vertical",
        gap: 3,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["Type @ for mentions (blue) or / for commands (yellow)"] }),
            h(ChatComposer, { onSubmit: () => setValue(''), input: h(ChatComposerInput, {
                    value: value.value,
                    onChange: setValue,
                    triggers: [mentionTrigger, commandTrigger],
                    placeholder: "Type @ or / ..."
                }) }),
            h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                    "Value: ",
                    JSON.stringify(value.value)
                ] })
        ] }));
  },
});
</script>
