<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, Divider, HStack, Heading, Text, VStack, type BottomSheetHeight} from '@syntrofic/core';

const descriptions: Record<BottomSheetHeight, string> = {
    hug: 'Hug fits short, bounded content.',
    capped: 'Capped starts at a comfortable mid-height for lists and filters.',
    tall: 'Tall reserves most of the viewport for long or changing content.',
};
export default defineComponent({
  name: "BottomSheetHeights",
  setup() {
    const height = ref<BottomSheetHeight | null>(null);
    const setHeight = (value: BottomSheetHeight | null) => { height.value = value; };
    return () => (h(Fragment, null, [
        h(HStack, { gap: 2, wrap: "wrap" }, { default: () => [
                h(Button, { label: "Open hug", onClick: () => setHeight('hug') }),
                h(Button, { label: "Open capped", onClick: () => setHeight('capped') }),
                h(Button, { label: "Open tall", onClick: () => setHeight('tall') })
            ] }),
        h(BottomSheet, {
            isOpen: height.value != null,
            onOpenChange: (isOpen: boolean) => { if (!isOpen) setHeight(null); },
            label: `${height.value ?? 'Hug'} height`,
            height: height.value ?? 'hug'
        }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                        h(Heading, { level: 3 }, { default: () => [
                                height.value ?? 'Hug',
                                " height"
                            ] }),
                        h(Divider, null),
                        h(Text, { type: "body" }, { default: () => [descriptions[height.value ?? 'hug']] }),
                        h(Button, { label: "Close", onClick: () => setHeight(null) })
                    ] })] })
    ]));
  },
});
</script>
