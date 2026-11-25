<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {TreeList} from '@syntrofic/core';

const noop = () => { };
export default defineComponent({
  name: "TreeListNavigationTree",
  setup() {
    return () => (h(TreeList, { items: [
            {
                id: 'nav',
                label: 'Navigation',
                isExpanded: true,
                children: [
                    { id: 'home', label: 'Home', onClick: noop },
                    { id: 'about', label: 'About', onClick: noop, isSelected: true },
                    { id: 'contact', label: 'Contact', onClick: noop },
                ],
            },
        ] }));
  },
});
</script>
