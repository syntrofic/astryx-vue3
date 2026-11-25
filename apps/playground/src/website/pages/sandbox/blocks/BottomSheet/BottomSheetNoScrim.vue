<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {BottomSheet, Button, Divider, Heading, Section, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "BottomSheetNoScrim",
  setup() {
    const isOpen = ref(false);
    const setIsOpen = (value: typeof isOpen.value) => { isOpen.value = value; };
    const backgroundClicks = ref(0);
    const setBackgroundClicks = (value: typeof backgroundClicks.value) => { backgroundClicks.value = value; };
    return () => (h(Section, { padding: 4 }, { default: () => [
            h(VStack, { gap: 3 }, { default: () => [
                    h(Heading, { level: 3 }, { default: () => ["Nearby places"] }),
                    h(Text, { type: "body" }, { default: () => [
                            "Background interactions: ",
                            backgroundClicks.value
                        ] }),
                    h(Button, { label: "Interact with page", variant: "secondary", onClick: () => setBackgroundClicks(backgroundClicks.value + 1) }),
                    h(Button, { label: "Show place details", onClick: () => setIsOpen(true) })
                ] }),
            h(BottomSheet, {
                isOpen: isOpen.value,
                onOpenChange: setIsOpen,
                label: "Place details",
                height: "hug",
                hasScrim: false
            }, { default: () => [h(VStack, { gap: 4 }, { default: () => [
                            h(Heading, { level: 3 }, { default: () => ["Central Park"] }),
                            h(Divider, null),
                            h(Text, { type: "body" }, { default: () => ["The page remains visible and interactive behind this sheet."] }),
                            h(Button, { label: "Close details", onClick: () => setIsOpen(false) })
                        ] })] })
        ] }));
  },
});
</script>
