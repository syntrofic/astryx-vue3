<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Button, Icon, Section, Stack, Text, useToast} from '@syntrofic/core';

import { CheckIcon } from './blockIcons';
const FEATURES = [
    '10 team members',
    'Unlimited projects',
    'Priority support',
    'Advanced analytics',
];
export default defineComponent({
  name: "SectionWashHighlight",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, { direction: "vertical", gap: 2 }, { default: () => [
            h(Section, { variant: "section", padding: 4 }, { default: () => [h(Stack, { direction: "vertical", gap: 3, hAlign: "center" }, { default: () => [
                            h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                    h(Text, { type: "display-3" }, { default: () => ["Pro Plan"] }),
                                    h(Text, { type: "body", color: "secondary" }, { default: () => ["Everything you need to scale your team."] })
                                ] }),
                            h(Stack, { direction: "vertical", gap: 2 }, { default: () => [FEATURES.map(feature => (h(Stack, {
                                        key: feature,
                                        direction: "horizontal",
                                        gap: 2,
                                        vAlign: "center"
                                    }, { default: () => [
                                            h(Icon, { icon: CheckIcon, size: "sm" }),
                                            h(Text, { type: "body" }, { default: () => [feature] })
                                        ] })))] })
                        ] })] }),
            h(Section, { variant: "muted", padding: 6 }, { default: () => [h(Stack, { direction: "vertical", gap: 2, hAlign: "center" }, { default: () => [
                            h(Stack, { direction: "horizontal", gap: 2, vAlign: "center" }, { default: () => [
                                    h(Text, { type: "display-3" }, { default: () => ["$49"] }),
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["/ month"] })
                                ] }),
                            h(Button, { label: "Upgrade", variant: "primary", onClick: () => showToast({ body: 'Demo: the upgrade would start here' }) })
                        ] })] })
        ] }));
  },
});
</script>
