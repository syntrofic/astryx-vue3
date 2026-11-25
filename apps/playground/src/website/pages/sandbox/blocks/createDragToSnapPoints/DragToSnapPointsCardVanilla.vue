<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, onBeforeUnmount} from 'vue';
import {createDragToSnapPoints} from '@syntrofic/core';

const PLACES = ['Hand', 'Table', 'Discard pile'];
/**
 * A card that snaps between three places, in plain JavaScript: no React
 * below this line. It returns a function that takes it down again.
 */
function mountCard(table: HTMLElement, buttons: HTMLElement) {
    const card = table.ownerDocument.createElement('div');
    card.textContent = 'Q\u2665';
    Object.assign(card.style, {
        width: '96px',
        height: '136px',
        display: 'grid',
        placeItems: 'center',
        font: 'bold 36px system-ui, sans-serif',
        // The theme's surface and text, so the card reads in light and dark.
        borderRadius: 'var(--radius-container)',
        backgroundColor: 'var(--color-background-surface)',
        color: 'var(--color-text-primary)',
        boxShadow: '0 2px 8px var(--color-shadow)',
        touchAction: 'none',
        cursor: 'grab',
        userSelect: 'none',
    });
    table.append(card);
    const status = table.ownerDocument.createElement('div');
    status.setAttribute('aria-live', 'polite');
    Object.assign(status.style, { position: 'absolute', clip: 'rect(0 0 0 0)' });
    table.append(status);
    // The places run in reading order, so leftward in a right-to-left layout.
    // There the snap points are negative, so they sort the other way round.
    const steps = [0, 110, 220];
    const isRtl = table.ownerDocument.defaultView?.getComputedStyle(table).direction === 'rtl';
    const placeAt = (index: number) => (isRtl ? steps.length - 1 - index : index);
    const snap = createDragToSnapPoints(card, {
        axis: 'x',
        snapPoints: isRtl ? steps.map(step => -step) : steps,
        onSettle: index => {
            status.textContent = `The card is on the ${PLACES[placeAt(index)].toLowerCase()}.`;
        },
    });
    const controls = PLACES.map((name, index) => {
        const button = table.ownerDocument.createElement('button');
        button.type = 'button';
        button.textContent = name;
        // The Astryx reset removes a native button's own look, so these take the
        // theme's secondary button look.
        Object.assign(button.style, {
            height: 'var(--size-element-md)',
            paddingInline: 'var(--spacing-3)',
            border: 'none',
            borderRadius: 'var(--radius-element)',
            backgroundColor: 'var(--color-neutral)',
            color: 'var(--color-text-primary)',
            font: 'inherit',
            fontSize: 'var(--text-label-size)',
            fontWeight: 'var(--font-weight-medium)',
            cursor: 'pointer',
        });
        button.addEventListener('click', () => snap.settleTo(placeAt(index)));
        buttons.append(button);
        return button;
    });
    return () => {
        snap.destroy();
        for (const button of controls) {
            button.remove();
        }
        card.remove();
        status.remove();
    };
}
/**
 * Mounts the card when the wrapper attaches, and takes it down when it
 * detaches: its cleanup is the callback ref's.
 */
function mountTable(wrapper: HTMLDivElement | null) {
    if (wrapper == null) {
        return undefined;
    }
    const table = wrapper.firstElementChild as HTMLElement;
    const buttons = wrapper.lastElementChild as HTMLElement;
    return mountCard(table, buttons);
}
export default defineComponent({
  name: "DragToSnapPointsCardVanilla",
  setup() {
    let dispose: (() => void) | undefined;
    function bindTable(wrapper: unknown): void {
        dispose?.();
        dispose = mountTable(wrapper as HTMLDivElement | null);
    }
    onBeforeUnmount(() => {
        dispose?.();
        dispose = undefined;
    });
    return () => (h("div", { ref: bindTable, style: { display: 'grid', gap: "16px", padding: "16px", maxWidth: "380px" } }, [
        h("div", { style: {
                position: 'relative',
                height: "150px",
                display: 'flex',
                alignItems: 'center',
            } }),
        h("div", { style: { display: 'flex', gap: "8px" } })
    ]));
  },
});
</script>
