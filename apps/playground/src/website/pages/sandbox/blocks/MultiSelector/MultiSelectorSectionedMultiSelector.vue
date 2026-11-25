<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {MultiSelector} from '@syntrofic/core';

export default defineComponent({
  name: "MultiSelectorSectionedMultiSelector",
  setup() {
    const value = ref<string[]>([]);
    return () => (h("div", { style: { width: "300px" } }, [h(MultiSelector, {
            label: "Permissions",
            options: [
                {
                    type: 'section',
                    title: 'Read',
                    options: [
                        { value: 'read_posts', label: 'Read posts' },
                        { value: 'read_comments', label: 'Read comments' },
                        { value: 'read_users', label: 'Read users' },
                    ],
                },
                {
                    type: 'section',
                    title: 'Write',
                    options: [
                        { value: 'write_posts', label: 'Write posts' },
                        { value: 'write_comments', label: 'Write comments' },
                    ],
                },
            ],
            value: value.value,
            onChange: (next: string[]) => { value.value = next; },
            placeholder: "Select permissions..."
        })]));
  },
});
</script>
