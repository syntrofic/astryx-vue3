<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, onBeforeUnmount, ref} from 'vue';
import {Button, ChatComposer, ChatComposerDrawer, ChatComposerInput, DropdownMenu, Icon, ProgressBar, Stack, Text, Token, useToast} from '@syntrofic/core';

import { MentionIcon, SettingsIcon, MicrophoneIcon, AttachIcon, SparklesIcon, } from './blockIcons';
export default defineComponent({
  name: "ChatComposerFullFeatured",
  setup() {
    const showToast = useToast();
    const isStreaming = ref(false);
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    function stopStreaming(): void {
      clearTimeout(finishTimer);
      finishTimer = undefined;
      isStreaming.value = false;
    }
    function startStreaming(): void {
      clearTimeout(finishTimer);
      isStreaming.value = true;
      finishTimer = setTimeout(stopStreaming, 3000);
    }
    onBeforeUnmount(stopStreaming);
    return () => (h(Stack, {
        direction: "vertical",
        gap: 4,
        width: 450,
        maxWidth: "100%"
    }, { default: () => [
            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["All slots populated"] }),
            h(ChatComposer, {
                onSubmit: (submitted: string) => {
                    console.log('Sent:', submitted);
                    startStreaming();
                },
                isStopShown: isStreaming.value,
                onStop: stopStreaming,
                placeholder: "Ask me anything...",
                input: h(ChatComposerInput, { style: { minHeight: "44px" } }),
                drawer: h(ChatComposerDrawer, { count: 5 }, { default: () => [
                        h(Token, { label: "design-spec.pdf", onRemove: () => { } }),
                        h(Token, { label: "requirements.docx", onRemove: () => { } }),
                        h(Token, { label: "wireframes.fig", onRemove: () => { } }),
                        h(Token, { label: "api-spec.yaml", onRemove: () => { } }),
                        h(Token, { label: "user-research.csv", onRemove: () => { } })
                    ] }),
                headerActions: h(Fragment, null, [
                    h(Button, {
                        onClick: () => showToast({ body: 'Demo: a mention picker would open here' }),
                        label: "Mention",
                        variant: "ghost",
                        size: "sm",
                        icon: h(Icon, { icon: MentionIcon }),
                        isIconOnly: true
                    }),
                    h(Button, {
                        onClick: () => showToast({ body: 'Demo: a file picker would open here' }),
                        label: "Attach file",
                        variant: "ghost",
                        size: "sm",
                        icon: h(Icon, { icon: AttachIcon }),
                        isIconOnly: true
                    })
                ]),
                headerContext: h(ProgressBar, { label: "Context window", value: 50, isLabelHidden: true }),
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
                            { label: 'Model C', onClick: () => { } },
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
