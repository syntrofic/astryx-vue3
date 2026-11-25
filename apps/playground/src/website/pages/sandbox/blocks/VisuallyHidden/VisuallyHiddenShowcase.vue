<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Card, HStack, Icon, IconButton, Text, VStack, VisuallyHidden, useImperativeAlertDialog, useToast} from '@syntrofic/core';

import { DownloadIcon, ShareIcon, DeleteIcon, } from './blockIcons';
import { AudioIcon } from './blockIcons';
const actions = [
    { label: 'Download', icon: DownloadIcon },
    { label: 'Share', icon: ShareIcon },
    { label: 'Delete', icon: DeleteIcon },
] as const;
/**
 * VisuallyHidden is invisible by design, so this hero teaches the concept by
 * contrast: the icon-only buttons are all a sighted user sees, while the
 * caption spells out the accessible name each one exposes. A live
 * <VisuallyHidden> region below announces the same names to assistive tech,
 * so the demo genuinely exercises the component it documents.
 */
export default defineComponent({
  name: "VisuallyHiddenShowcase",
  setup() {
    const showToast = useToast();
    const confirm = useImperativeAlertDialog();
    return () => (h(VStack, { gap: 5, hAlign: "center" }, { default: () => [
            h(HStack, {
                gap: 6,
                vAlign: "stretch",
                wrap: "wrap",
                hAlign: "center"
            }, { default: () => [
                    h(Card, { variant: "muted" }, { default: () => [h(VStack, { gap: 4, hAlign: "center" }, { default: () => [
                                    h(Text, { type: "supporting", color: "secondary" }, { default: () => ["What you see"] }),
                                    h(HStack, { gap: 2 }, { default: () => [actions.map(({ label, icon }) => (h(IconButton, {
                                                key: label,
                                                label: label,
                                                icon: h(Icon, { icon: icon }),
                                                variant: "ghost",
                                                onClick: () => label === 'Delete'
                                                    ? confirm.show({
                                                        title: 'Delete this item?',
                                                        description: "This demo won't delete anything.",
                                                        actionLabel: 'Delete',
                                                        onAction: () => {
                                                            confirm.hide();
                                                            // Demo only: replace this toast with the call that performs the action.
                                                            showToast({
                                                                body: 'Demo: the item would be deleted here',
                                                            });
                                                        },
                                                    })
                                                    : showToast({
                                                        body: `Demo: the ${label.toLowerCase()} action would run here`,
                                                    })
                                            })))] })
                                ] })] }),
                    h(Card, { variant: "muted" }, { default: () => [h(VStack, { gap: 4, hAlign: "start" }, { default: () => [
                                    h(HStack, { gap: 2, vAlign: "center" }, { default: () => [
                                            h(Icon, { icon: AudioIcon, size: "sm" }),
                                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["What a screen reader hears"] })
                                        ] }),
                                    h(VStack, { gap: 2 }, { default: () => [actions.map(({ label }) => (h(Text, { key: label, type: "body" }, { default: () => [
                                                    label,
                                                    ", button"
                                                ] })))] })
                                ] })] })
                ] }),
            h(VisuallyHidden, { as: "div", "aria-live": "polite" }, { default: () => ["Actions available: Download, Share, Delete."] }),
            confirm.element
        ] }));
  },
});
</script>
