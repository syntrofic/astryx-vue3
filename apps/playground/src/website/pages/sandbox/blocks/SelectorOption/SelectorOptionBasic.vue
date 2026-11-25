<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector, SelectorOption, type SelectorOptionData} from '@syntrofic/core';

const descriptions: Record<string, string> = {
    admin: 'Full access to all resources',
    editor: 'Can edit and publish content',
    viewer: 'Read-only access',
};
const roles = [
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' },
];
export default defineComponent({
  name: "SelectorOptionBasic",
  setup() {
    const value = ref<string | undefined>('editor');
    const setValue = (next: string | undefined) => { value.value = next; };
    return () => (h(Selector, {
        controlStyle: { width: "300px" },
        label: "Role",
        options: roles,
        value: value.value,
        onChange: setValue,
        placeholder: "Assign a role...",
        renderOption: (option: SelectorOptionData) => (h(SelectorOption, { label: option.label, description: descriptions[option.value] }))
    }));
  },
});
</script>
