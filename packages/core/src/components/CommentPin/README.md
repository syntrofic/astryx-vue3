# CommentPin

`CommentPin` is the Core annotation button from Astryx 0.7.23. The caller owns position, grouping, and the opened thread. Give the button an action label that includes relevant unread or group information.

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {CommentPin, type CommentUser} from '@syntrofic/core/CommentPin';

const open = ref(false);
const participants: [CommentUser] = [{id: 'ada', name: 'Ada Lovelace', src: '/ada.png'}];
</script>

<template>
  <CommentPin label="Open comment from Ada" :participants="participants"
    :is-highlighted="open" :aria-expanded="open" @click="open = !open" />
</template>
```

`isHighlighted` draws the accent ring and leaves the accessibility state to the caller. The button remains focusable while disabled. A template ref exposes `el` and `focus()`. No slot is required. A single thread shows the first participant. A group shows up to three distinct faces and replaces the third with an overflow indicator when more people participate.

The Lab entry and its `avatarSrc`, `isSelected`, `isDimmed`, and `isResolved` options remain available. Prefer `src` and `isHighlighted` for new code.
