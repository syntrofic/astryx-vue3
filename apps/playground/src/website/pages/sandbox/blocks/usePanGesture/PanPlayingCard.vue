<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, Center, Text, VStack, useAnnounce, usePanGesture} from '@syntrofic/core';

const DECK = [
    { face: 'A\u2660', name: 'Ace of spades' },
    { face: 'K\u2665', name: 'King of hearts' },
    { face: 'Q\u2663', name: 'Queen of clubs' },
    { face: 'J\u2666', name: 'Jack of diamonds' },
];
/** A release faster than this (px/s) throws the card away. */
const THROW_SPEED = 1000;
/** How far a thrown card travels while it fades, px. */
const THROW_DISTANCE = 160;
const styles = {
    // A wash under the stage, so the card on top reads in light and dark themes.
    stage: {
        backgroundColor: "var(--color-neutral)",
        borderRadius: "var(--radius-container)",
        overflow: 'hidden',
    },
    card: { cursor: 'grab', userSelect: 'none' },
    // A gentle release settles the card back, unless the person reduces motion.
    settle: {},
    // A flick throws it off to one side as it fades.
    thrown: {
        opacity: 0,
    },
    drag: (x: number, y: number) => ({ translate: `${x}px ${y}px` }),
} as const;
type Pose = {
    x: number;
    y: number;
    motion: 'rest' | 'settle' | 'thrown';
};
export default defineComponent({
  name: "PanPlayingCard",
  setup() {
    const cardEl = ref<HTMLElement | null>(null);
    const top = ref(0);
    const setTop = (next: typeof top.value) => { top.value = next; };
    const pose = ref<Pose>({ x: 0, y: 0, motion: 'rest' });
    const setPose = (next: Pose) => { pose.value = next; };
    const announce = useAnnounce();
    /** A throw is in flight: the next card is dealt when it ends. */
    const throwing = ref(false);
    /** The drag in progress met a throw: the rest of it moves nothing. */
    const ignoringDrag = ref(false);
    const shown = () => DECK[top.value % DECK.length];
    function discard(direction: number) {
        const element = cardEl.value;
        // One throw at a time: a second Discard during it would deal twice.
        if (element == null || throwing.value) {
            return;
        }
        throwing.value = true;
        ignoringDrag.value = true;
        setPose({ x: direction * THROW_DISTANCE, y: 0, motion: 'thrown' });
        // The next card's face and its place at the center commit together.
        const dealNext = () => {
            throwing.value = false;
            announce(`${shown().name} discarded`);
            setTop(top.value + 1);
            setPose({ x: 0, y: 0, motion: 'rest' });
        };
        const view = element.ownerDocument.defaultView;
        if (!view || view.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            dealNext();
            return;
        }
        // Once the throw's style applies, deal when its transitions settle: at
        // the theme's duration, or at once when a stylesheet stops them.
        view.requestAnimationFrame(() => {
            if (!element.isConnected) return;
            const ends = element.getAnimations().map(animation => animation.finished);
            void Promise.allSettled(ends).then(() => { if (element.isConnected) dealNext(); });
        });
    }
    usePanGesture(cardEl, {
        onPan: ({ state, translation, velocity }) => {
            // A drag that meets a throw is ignored to its end, or the next card
            // would jump to it.
            if (state === 'began') {
                ignoringDrag.value = throwing.value;
            }
            if (ignoringDrag.value) {
                return;
            }
            if (state === 'began' || state === 'changed') {
                setPose({ ...translation, motion: 'rest' });
            }
            else if (state === 'ended' && Math.abs(velocity.x) > THROW_SPEED) {
                discard(Math.sign(velocity.x));
            }
            else {
                setPose({ x: 0, y: 0, motion: 'settle' });
            }
        },
    });
    const bindCard = (instance: unknown) => {
        cardEl.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    };
    return () => (h(VStack, { gap: 4, padding: 4, width: "min(360px, 80vw)" }, { default: () => [
            h(Center, { height: 280, style: styles.stage }, { default: () => [h(Card, {
                        ref: bindCard,
                        role: "img",
                        "aria-label": shown().name,
                        width: 80,
                        height: 112,
                        elevation: "med",
                        class: `pan-card pan-card--${pose.value.motion}`,
                        style: [styles.card, styles.drag(pose.value.x, pose.value.y), pose.value.motion !== "rest" && styles[pose.value.motion]]
                    }, { default: () => [h(Center, { height: "100%" }, { default: () => [h(Text, { size: "3xl", weight: "bold" }, { default: () => [shown().face] })] })] })] }),
            h(Button, { label: "Discard the top card", onClick: () => discard(1) })
        ] }));
  },
});
</script>

<style>
.pan-card--settle { transition: translate var(--duration-medium) var(--ease-move); }
.pan-card--thrown {
  transition: translate var(--duration-exit) var(--ease-exit), opacity var(--duration-exit) var(--ease-exit);
}
@media (prefers-reduced-motion: reduce) {
  .pan-card--settle, .pan-card--thrown { transition: none; }
}
</style>
