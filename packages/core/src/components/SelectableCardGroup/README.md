# SelectableCardGroup

Use a controlled group with a label and one unique value on each card.

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {SelectableCard, SelectableCardGroup} from '@syntrofic/core';
const plan = ref<string | null>('basic');
</script>

<template>
  <SelectableCardGroup label="Plan" type="singleClearable" html-name="plan"
    :value="plan" @change="plan = $event">
    <SelectableCard label="Basic" value="basic">Basic</SelectableCard>
    <SelectableCard label="Pro" value="pro">Pro</SelectableCard>
  </SelectableCardGroup>
</template>
```

Single selection uses a radio group. Use `type="multiple"` with a string array for checkboxes. The previous Lab entry, `selectionMode` and `SelectableCardGroupItem` remain available.
