<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Selector, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "SelectorWithStatus",
  setup() {
    const value1 = ref<string | null | undefined>();
    const value2 = ref<string | null | undefined>('viewer');
    const value3 = ref<string | null | undefined>('admin');
    return () => (h("div", { style: { width: "300px" } }, [h(VStack, { gap: 6 }, { default: () => [
                h(Selector, {
                    label: "Role",
                    options: [
                        { value: 'admin', label: 'Admin' },
                        { value: 'editor', label: 'Editor' },
                        { value: 'viewer', label: 'Viewer' },
                    ],
                    value: value1.value,
                    onChange: (next: string | null) => { value1.value = next; },
                    placeholder: "Choose a role...",
                    status: { type: 'error', message: 'Please select a role' }
                }),
                h(Selector, {
                    label: "Role",
                    options: [
                        { value: 'admin', label: 'Admin' },
                        { value: 'editor', label: 'Editor' },
                        { value: 'viewer', label: 'Viewer' },
                    ],
                    value: value2.value,
                    onChange: (next: string | null) => { value2.value = next; },
                    status: { type: 'warning', message: 'Viewer has limited access' }
                }),
                h(Selector, {
                    label: "Role",
                    options: [
                        { value: 'admin', label: 'Admin' },
                        { value: 'editor', label: 'Editor' },
                        { value: 'viewer', label: 'Viewer' },
                    ],
                    value: value3.value,
                    onChange: (next: string | null) => { value3.value = next; },
                    status: { type: 'success' }
                })
            ] })]));
  },
});
</script>
