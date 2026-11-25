<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Card, Heading, Icon, Section, Toolbar, useToast} from '@syntrofic/core';

import { ArrowLeftIcon } from './blockIcons';
export default defineComponent({
  name: "ToolbarThreeSlot",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { style: { width: "600px", maxWidth: '100%', height: '100%', marginTop: '260px' } }, { default: () => [
            h(Toolbar, {
                label: "Document toolbar",
                dividers: ['bottom'],
                startContent: h(Button, {
                    label: "Back",
                    variant: "ghost",
                    icon: h(Icon, { icon: ArrowLeftIcon, class: "toolbar-block-back-icon" }),
                    isIconOnly: true,
                    onClick: () => showToast({ body: 'Demo: the previous page would open here' })
                }),
                centerContent: h(Heading, { level: 4 }, { default: () => ["Title"] }),
                endContent: h(Fragment, null, [
                    h(Button, { onClick: () => showToast({ body: 'Demo: your changes would be discarded here' }), label: "Discard", variant: "secondary" }),
                    h(Button, { onClick: () => showToast({ body: 'Demo: your changes would be saved here' }), label: "Save", variant: "primary" })
                ])
            }),
            h(Section, null)
        ] }));
  },
});
</script>

<style>
.toolbar-block-back-icon:dir(rtl) { transform: scaleX(-1); }
</style>
