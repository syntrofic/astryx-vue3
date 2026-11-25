<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, Icon, Section, Tab, TabList, Toolbar, useToast} from '@syntrofic/core';

import type {CSSProperties} from 'vue';
import { AddIcon } from './blockIcons';
const card: CSSProperties = {
    width: '100%',
    maxWidth: '500px',
    height: '100%',
    marginTop: '200px',
};
export default defineComponent({
  name: "ToolbarWithTabs",
  setup() {
    const showToast = useToast();
    const tab = ref('overview');
    const setTab = (value: typeof tab.value) => { tab.value = value; };
    return () => (h(Card, { style: card }, { default: () => [
            h(Toolbar, {
                label: "Section navigation",
                dividers: ['bottom'],
                startContent: h(TabList, { value: tab.value, onChange: setTab }, { default: () => [
                        h(Tab, { value: "overview", label: "Overview" }),
                        h(Tab, { value: "analytics", label: "Analytics" }),
                        h(Tab, { value: "settings", label: "Settings" })
                    ] }),
                endContent: h(Button, {
                    label: "New item",
                    icon: h(Icon, { icon: AddIcon }),
                    isIconOnly: true,
                    onClick: () => showToast({ body: 'Demo: a new item would be created here' })
                })
            }),
            h(Section, null)
        ] }));
  },
});
</script>
