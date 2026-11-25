<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h} from 'vue';
import {Button, ChatComposer, DropdownMenu, Icon, Stack, Text, useToast} from '@syntrofic/core';

import { SettingsIcon, MicrophoneIcon, SparklesIcon, } from './blockIcons';
export default defineComponent({
  name: "ChatComposerFlat",
  setup() {
    const showToast = useToast();
    return () => (h(Stack, {
        direction: "vertical",
        gap: 2,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["elevation=&quot;none&quot; \u2014 flat, with a text-input-style border and focus ring"] }),
            h(ChatComposer, {
                elevation: "none",
                onSubmit: (submitted: string) => {
                    console.log('Sent:', submitted);
                },
                footerActions: h(Fragment, null, [
                    h(DropdownMenu, { button: {
                            label: 'Auto',
                            variant: 'ghost',
                            size: 'md',
                            icon: h(Icon, { icon: SparklesIcon, size: "sm" }),
                            children: 'Auto',
                        }, menuWidth: 200, items: [
                            { label: 'Auto', onClick: () => { } },
                            { label: 'Model A', onClick: () => { } },
                            { label: 'Model B', onClick: () => { } },
                        ] }),
                    h(DropdownMenu, { button: {
                            label: 'Settings',
                            variant: 'ghost',
                            size: 'md',
                            icon: h(Icon, { icon: SettingsIcon, size: "sm" }),
                            children: 'Settings',
                        }, menuWidth: 200, items: [
                            { label: 'Preferences', onClick: () => { } },
                            { label: 'Keyboard shortcuts', onClick: () => { } },
                            { label: 'About', onClick: () => { } },
                        ] })
                ]),
                sendActions: h(Button, {
                    label: "Microphone",
                    variant: "ghost",
                    size: "md",
                    icon: h(Icon, { icon: MicrophoneIcon }),
                    isIconOnly: true,
                    onClick: () => showToast({ body: 'Demo: voice input would start here' })
                })
            })
        ] }));
  },
});
</script>
