# TransferList

`TransferList` and `TransferListSelector` follow the Astryx 0.7.23 Core entries. Both take a controlled array of option values and emit `change` and `update:value`. The selector supports immediate updates or a staged draft with Apply and Cancel.

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {TransferList} from '@syntrofic/core/TransferList';

const options = [{value: 'name', label: 'Name'}, {value: 'owner', label: 'Owner'}];
const selected = ref<string[]>(['name']);
</script>

<template>
  <TransferList v-model:value="selected" label="Visible columns" :options="options"
    has-search has-select-all has-clear empty-search-text="No matching columns" />
</template>
```

Use the `option` scoped slot with `{option, side}` or pass `renderOption` to customize each row. `emptySearchText` accepts a string or Vue node. A list ref exposes the root group as `el`. The selector passes field container styles to `ComplexSelector`.

Reordering uses Core List and its shared `createReorderable` handle. Pass `handle: {placement: 'start', revealBehavior: 'adaptive'}` to show a leading grip on hover or focus, or keep the default visible trailing grip. Filtering pauses reordering and preserves space for the grip. The Lab exports and `noResultsText` alias remain available.
