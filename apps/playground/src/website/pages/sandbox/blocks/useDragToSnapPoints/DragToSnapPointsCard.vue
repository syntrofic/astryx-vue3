<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref, watchPostEffect} from 'vue';
import {Button, Card, HStack, Text, VStack, VisuallyHidden, useDragToSnapPoints} from '@syntrofic/core';

const PLACES = ['Hand', 'Table', 'Discard pile'];
/** How far along the row each place sits, in px from where the card rests. */
const STEPS = [0, 110, 220];
export default defineComponent({
  name: "DragToSnapPointsCard",
  setup() {
    const cardEl = ref<HTMLElement | null>(null);
    const place = ref(0);
    const setPlace = (next: typeof place.value) => { place.value = next; };
    // The places run in reading order, so leftward in a right-to-left layout.
    // There the snap points are negative, so they sort the other way round.
    // The direction is the one the card renders in.
    const isRtl = ref(false);
    const setIsRtl = (next: typeof isRtl.value) => { isRtl.value = next; };
    // Reads the direction the browser computed for the card once it is laid
    // out.
    watchPostEffect(() => {
        if (cardEl.value != null) {
            setIsRtl(cardEl.value.ownerDocument.defaultView?.getComputedStyle(cardEl.value).direction === 'rtl');
        }
    });
    const placeAt = (index: number) => (isRtl.value ? STEPS.length - 1 - index : index);
    const { settleTo } = useDragToSnapPoints(cardEl, () => ({
        axis: 'x',
        snapPoints: isRtl.value ? STEPS.map(step => -step) : STEPS,
        onSettle: index => setPlace(placeAt(index)),
    }));
    const bindCard = (instance: unknown) => {
        cardEl.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    };
    return () => (h(VStack, { gap: 4, style: { maxWidth: "380px", padding: "16px" } }, { default: () => [
            h(Text, { type: "body" }, { default: () => ["Drag the card sideways and let go: it settles on the nearest place, or the next one after a quick flick."] }),
            h(HStack, { gap: 2, style: { height: "150px", alignItems: 'center' } }, { default: () => [h(Card, {
                        ref: bindCard,
                        width: 96,
                        minHeight: 136,
                        style: { touchAction: 'none', cursor: 'grab', userSelect: 'none' },
                        "aria-label": `Queen of hearts, on the ${PLACES[place.value].toLowerCase()}`
                    }, { default: () => [h(VStack, { gap: 1, hAlign: "center", style: { paddingBlock: "32px" } }, { default: () => [
                                    h(Text, { type: "display-2", weight: "bold" }, { default: () => ["Q"] }),
                                    h(Text, { type: "display-3" }, { default: () => ['\u2665'] })
                                ] })] })] }),
            h(HStack, { gap: 2 }, { default: () => [PLACES.map((name, index) => (h(Button, {
                        key: name,
                        label: name,
                        variant: index === place.value ? 'primary' : 'secondary',
                        onClick: () => settleTo(placeAt(index))
                    })))] }),
            h(VisuallyHidden, { as: "div", "aria-live": "polite" }, { default: () => [`The card is on the ${PLACES[place.value].toLowerCase()}.`] })
        ] }));
  },
});
</script>
