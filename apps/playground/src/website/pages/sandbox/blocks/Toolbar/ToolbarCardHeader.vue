<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, Card, Heading, Icon, Section, Toolbar, useToast} from '@syntrofic/core';

import { FunnelIcon, AddIcon } from './blockIcons';
export default defineComponent({
  name: "ToolbarCardHeader",
  setup() {
    const showToast = useToast();
    return () => (h(Card, { style: { width: "500px", maxWidth: '100%', height: '100%', marginTop: '260px' } }, { default: () => [
            h(Toolbar, {
                label: "User list actions",
                size: "sm",
                dividers: ['bottom'],
                startContent: h(Heading, { level: 4 }, { default: () => ["Card title"] }),
                endContent: h(Fragment, null, [
                    h(Button, {
                        onClick: () => showToast({ body: 'Demo: user filters would open here' }),
                        label: "Filter",
                        variant: "ghost",
                        icon: h(Icon, { icon: FunnelIcon }),
                        isIconOnly: true
                    }),
                    h(Button, {
                        onClick: () => showToast({ body: 'Demo: an add-user form would open here' }),
                        label: "Add user",
                        icon: h(Icon, { icon: AddIcon }),
                        isIconOnly: true
                    })
                ])
            }),
            h(Section, null)
        ] }));
  },
});
</script>
