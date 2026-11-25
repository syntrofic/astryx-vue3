<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, TreeList, rtlStyles} from '@syntrofic/core';

import { SettingsIcon, ChevronRightIcon } from './blockIcons';
export default defineComponent({
  name: "TreeListInteractiveSettings",
  setup() {
    return () => (h(TreeList, { items: [
            {
                id: 'settings',
                label: 'Settings',
                isExpanded: true,
                startContent: h(Icon, { icon: SettingsIcon, size: "sm" }),
                children: [
                    {
                        id: 'general',
                        label: 'General',
                        onClick: () => { },
                    },
                    {
                        id: 'advanced',
                        label: 'Advanced',
                        onClick: () => { },
                    },
                ],
            },
            {
                id: 'docs',
                label: 'Documentation',
                href: '#',
                endContent: (h(Icon, { icon: ChevronRightIcon, size: "sm", class: rtlStyles.mirror })),
            },
        ] }));
  },
});
</script>
