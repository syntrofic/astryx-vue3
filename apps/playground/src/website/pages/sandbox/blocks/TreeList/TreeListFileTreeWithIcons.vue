<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Icon, TreeList} from '@syntrofic/core';

import { FolderIcon, FileIcon } from './blockIcons';
export default defineComponent({
  name: "TreeListFileTreeWithIcons",
  setup() {
    return () => (h(TreeList, { items: [
            {
                id: 'src',
                label: 'src',
                isExpanded: true,
                startContent: h(Icon, { icon: FolderIcon, size: "sm" }),
                children: [
                    {
                        id: 'app',
                        label: 'App.tsx',
                        onClick: () => { },
                        startContent: h(Icon, { icon: FileIcon, size: "sm" }),
                    },
                    {
                        id: 'index',
                        label: 'index.tsx',
                        onClick: () => { },
                        startContent: h(Icon, { icon: FileIcon, size: "sm" }),
                    },
                ],
            },
            {
                id: 'pkg',
                label: 'package.json',
                onClick: () => { },
                startContent: h(Icon, { icon: FileIcon, size: "sm" }),
            },
        ] }));
  },
});
</script>
