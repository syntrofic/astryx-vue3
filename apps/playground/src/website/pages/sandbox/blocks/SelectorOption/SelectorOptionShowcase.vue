<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector, SelectorOption, type SelectorOptionData} from '@syntrofic/core';

import { UserIcon } from './blockIcons';
const descriptions: Record<string, string> = {
    admin: 'Full access to all resources',
    editor: 'Can edit and publish content',
    viewer: 'Read-only access',
    billing: 'Manage plans and payments',
};
const roles = [
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' },
    { value: 'billing', label: 'Billing' },
];
export default defineComponent({
  name: "SelectorOptionShowcase",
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
        renderOption: (option: SelectorOptionData) => (h(SelectorOption, { icon: UserIcon, label: option.label, description: descriptions[option.value] }))
    }));
  },
});
</script>
