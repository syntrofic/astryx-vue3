<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, HStack, Text, VStack, VisuallyHidden, useAnimator} from '@syntrofic/core';

const DECK = [
    { rank: 'A', suit: '\u2660', name: 'Ace of spades' },
    { rank: 'K', suit: '\u2665', name: 'King of hearts' },
    { rank: 'Q', suit: '\u2663', name: 'Queen of clubs' },
    { rank: 'J', suit: '\u2666', name: 'Jack of diamonds' },
];
/** A release faster than this (px/s) throws the card away. */
const THROW_SPEED = 1000;
/** The slowest throw, so a thrown card always leaves the table. */
const MIN_THROW = 1600;
interface Sample {
    t: number;
    x: number;
    y: number;
}
/**
 * The release velocity in px/s, over the 80 ms before the release: a finger
 * that held still before letting go releases at rest.
 */
function releaseVelocity(samples: Sample[], releasedAt: number): {
    x: number;
    y: number;
} {
    const recent = samples.filter(s => releasedAt - s.t <= 80);
    const first = recent[0];
    const last = recent.at(-1);
    if (last == null || first == null || last.t === first.t) {
        return { x: 0, y: 0 };
    }
    const seconds = (last.t - first.t) / 1000;
    return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}
export default defineComponent({
  name: "AnimatorPlayingCards",
  setup() {
    const cardEl = ref<HTMLElement | null>(null);
    const animator = useAnimator(cardEl);
    const top = ref(0);
    const setTop = (next: typeof top.value) => { top.value = next; };
    const status = ref('');
    const setStatus = (next: typeof status.value) => { status.value = next; };
    const drag = ref<{
        start: Sample;
        samples: Sample[];
    } | null>(null);
    // One discard at a time: a press while a card leaves deals no second card.
    const discarding = ref(false);
    const card = () => DECK[top.value % DECK.length];
    // Announces the discard and deals the next card in place of the old one.
    const dealNext = async () => {
        setStatus(`${card().name} discarded`);
        setTop(top.value + 1);
        animator.set({ x: 0, y: 0, rotate: 0, scale: 0.9, opacity: 0 });
        discarding.value = false;
        await animator.animate({ scale: 1, opacity: 1 });
    };
    // Starts a discard unless one runs. It also ends a drag in progress: the
    // drag's next move would take the discard's motion over and drag the dealt
    // card.
    const startDiscard = () => {
        if (discarding.value) {
            return false;
        }
        discarding.value = true;
        drag.value = null;
        return true;
    };
    // Throws the card away on its release velocity, then deals the next one.
    const discard = async (velocity: {
        x: number;
        y: number;
    }) => {
        if (!startDiscard()) {
            return;
        }
        const speed = Math.hypot(velocity.x, velocity.y);
        const boost = speed < MIN_THROW ? MIN_THROW / Math.max(speed, 1) : 1;
        const throwX = speed < 1 ? MIN_THROW : velocity.x * boost;
        // The card coasts on while it fades; once it is gone, the next card is
        // dealt in place, which ends the coast. A coast continues the person's
        // throw, so Reduce Motion keeps it.
        void animator.decay({ x: throwX, y: velocity.y * boost });
        await animator.animate({ opacity: 0 });
        await dealNext();
    };
    // The button moves the card off on the state-change motion: a planned
    // move, which Reduce Motion turns into a fade where the card is.
    const discardWithButton = async () => {
        if (!startDiscard()) {
            return;
        }
        await animator.animate({ x: 400, opacity: 0 });
        await dealNext();
    };
    const onPointerDown = (event: PointerEvent) => {
        // A leaving card takes no press. Pinning it would end its discard and deal
        // the next card under the finger.
        if (discarding.value) {
            return;
        }
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        // Pins the card where it shows, so the drag starts there. Only the
        // position stops, so a card fading in keeps fading in.
        const { x, y, rotate } = animator.get();
        animator.set({ x, y, rotate });
        const start = {
            t: event.timeStamp,
            x: event.clientX - x,
            y: event.clientY - y,
        };
        drag.value = { start, samples: [] };
    };
    const onPointerMove = (event: PointerEvent) => {
        const current = drag.value;
        if (current == null) {
            return;
        }
        const x = event.clientX - current.start.x;
        const y = event.clientY - current.start.y;
        current.samples.push({ t: event.timeStamp, x, y });
        // The card follows the finger, turning a little with the drag.
        animator.set({ x, y, rotate: x / 18 });
    };
    // A cancelled pointer was not let go, so the card springs back.
    const onPointerCancel = () => {
        if (drag.value == null) {
            return;
        }
        drag.value = null;
        void animator.animate({ x: 0, y: 0, rotate: 0 });
    };
    const onPointerUp = (event: PointerEvent) => {
        const current = drag.value;
        drag.value = null;
        if (current == null) {
            return;
        }
        const velocity = releaseVelocity(current.samples, event.timeStamp);
        if (Math.abs(velocity.x) > THROW_SPEED) {
            void discard(velocity);
        }
        else {
            // A gentle release springs back, carrying on as it was let go.
            void animator.animate({ x: 0, y: 0, rotate: 0 }, { velocity });
        }
    };
    const bindCard = (instance: unknown) => {
        cardEl.value = (instance as {el?: HTMLElement} | null)?.el ?? null;
    };
    return () => (h(VStack, { gap: 4, style: { maxWidth: "360px", padding: "16px" } }, { default: () => [
            h(Text, { type: "body" }, { default: () => ["Drag the card and let go. A gentle release springs it back; a quick flick throws it away."] }),
            h("div", { style: { height: "200px", display: 'grid', placeItems: 'center' } }, [h(Card, {
                    ref: bindCard,
                    width: 120,
                    minHeight: 170,
                    onPointerdown: onPointerDown,
                    onPointermove: onPointerMove,
                    onPointerup: onPointerUp,
                    onPointercancel: onPointerCancel,
                    style: { touchAction: 'none', cursor: 'grab', userSelect: 'none' },
                    role: "img",
                    "aria-label": card().name
                }, { default: () => [h(VStack, { gap: 1, hAlign: "center", style: { paddingBlock: "40px" } }, { default: () => [
                                h(Text, { type: "display-2", weight: "bold" }, { default: () => [card().rank] }),
                                h(Text, { type: "display-3" }, { default: () => [card().suit] })
                            ] })] })]),
            h(HStack, { gap: 2 }, { default: () => [
                    h(Button, { label: `Discard ${card().name}`, variant: "secondary", onClick: () => void discardWithButton() }),
                    h(Button, { label: "Shake", variant: "ghost", onClick: () => void animator.animate({ x: 0, rotate: 0 }, { velocity: { x: 900, rotate: 300 } }) })
                ] }),
            h(VisuallyHidden, { as: "div", "aria-live": "polite" }, { default: () => [status.value] })
        ] }));
  },
});
</script>
