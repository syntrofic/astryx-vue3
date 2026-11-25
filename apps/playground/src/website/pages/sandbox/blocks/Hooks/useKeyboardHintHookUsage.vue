<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Button, Card, HStack, Icon, useKeyboardHint, useListFocus} from '@syntrofic/core';

import {assignElement} from './hookRefs';
import { StarOutline } from './blockIcons';
import { StarSolid } from './blockIcons';
const STARS = [1, 2, 3, 4, 5];
export default defineComponent({
  name: "useKeyboardHintHookUsage",
  setup() {
    const rating = ref(0);
    const setRating = (next: typeof rating.value) => { rating.value = next; };
    // Left and Right move the rating, so the hint shows ← →.
    const hint = useKeyboardHint({ orientation: 'horizontal' });
    // Moves focus between the stars, right-to-left aware and stopping at the
    // ends; the tab stop stays with the checked star below.
    const list = useListFocus<HTMLElement>({
        itemSelector: '[role="radio"]',
        orientation: 'horizontal',
        wrap: false,
        hasHomeEnd: false,
    });
    const handleKeyDown = (e: KeyboardEvent) => {
        // Dismisses the hint on the first arrow press; never prevents the key.
        hint.onKeyDown(e);
        list.handleKeyDown(e);
        // The hook prevents the arrows it handled, so the rating follows focus.
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
            e.defaultPrevented) {
            setRating(list.getItems().indexOf(list.listRef.value?.ownerDocument.activeElement as HTMLElement) + 1);
        }
    };
    return () => (h(Card, { padding: 4 }, { default: () => [h(HStack, {
                ref: assignElement(list.listRef),
                gap: 1,
                role: "radiogroup",
                "aria-label": "Rating",
                onFocusin: hint.onFocus,
                onFocusout: hint.onBlur,
                onKeydown: handleKeyDown
            }, { default: () => [
                    STARS.map(star => (h(Button, {
                        key: star,
                        role: "radio",
                        "aria-checked": star === rating.value,
                        tabIndex: star === Math.max(rating.value, 1) ? 0 : -1,
                        label: star === 1 ? '1 star' : `${star} stars`,
                        variant: "ghost",
                        isIconOnly: true,
                        icon: h(Icon, { icon: star <= rating.value ? StarSolid : StarOutline }),
                        onClick: () => setRating(star)
                    }))),
                    hint.hintElement.value
                ] })] }));
  },
});
</script>
