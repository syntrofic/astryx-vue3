<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, Center, Icon, IconButton, Stack, useToast} from '@syntrofic/core';

import { BoldIcon, ItalicIcon, UnderlineIcon, ListIcon, LinkIcon, ImageIcon, } from './blockIcons';
export default defineComponent({
  name: "CenterHorizontal",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { width: 520, maxWidth: "100%", padding: 2 }, { default: () => [h(Center, { axis: "horizontal", width: "100%" }, { default: () => [h(Stack, { direction: "horizontal", gap: 0, vAlign: "center" }, { default: () => [
                            h(IconButton, {
                                label: "Bold",
                                icon: h(Icon, { icon: BoldIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the text would turn bold here' })
                            }),
                            h(IconButton, {
                                label: "Italic",
                                icon: h(Icon, { icon: ItalicIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the text would turn italic here' })
                            }),
                            h(IconButton, {
                                label: "Underline",
                                icon: h(Icon, { icon: UnderlineIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: the text would be underlined here' })
                            }),
                            h(IconButton, {
                                label: "List",
                                icon: h(Icon, { icon: ListIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: a list would start here' })
                            }),
                            h(IconButton, {
                                label: "Link",
                                icon: h(Icon, { icon: LinkIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: a link would be added here' })
                            }),
                            h(IconButton, {
                                label: "Image",
                                icon: h(Icon, { icon: ImageIcon }),
                                variant: "ghost",
                                size: "sm",
                                onClick: () => showToast({ body: 'Demo: an image would be added here' })
                            })
                        ] })] })] }));
  },
});
</script>
