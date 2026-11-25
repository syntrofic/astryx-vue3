<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {DropdownMenu, DropdownMenuDivider, DropdownMenuGroup, DropdownMenuItem, useToast} from '@syntrofic/core';

export default defineComponent({
  name: "DropdownMenuGroupShowcase",
  setup() {
    const showToast = useToast();
    return () => (h(DropdownMenu, { button: { label: 'Version' } }, { default: () => [
            h(DropdownMenuGroup, { title: "Version history" }, { default: () => [
                    h(DropdownMenuItem, { icon: "arrowDown", label: "Restore this version", onClick: () => showToast({ body: 'Demo: this version would be restored here' }) }),
                    h(DropdownMenuItem, { icon: "copy", label: "Compare with current", onClick: () => showToast({
                            body: 'Demo: a comparison with the current version would open here',
                        }) })
                ] }),
            h(DropdownMenuDivider, null),
            h(DropdownMenuGroup, { title: "Add to message" }, { default: () => [
                    h(DropdownMenuItem, { icon: "externalLink", label: "As a link", onClick: () => showToast({
                            body: 'Demo: a link would be added to your message here',
                        }) }),
                    h(DropdownMenuItem, { label: "As a snippet", onClick: () => showToast({
                            body: 'Demo: a snippet would be added to your message here',
                        }) })
                ] })
        ] }));
  },
});
</script>
