<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core';

export default defineComponent({
  name: "SegmentedControlItemBasic",
  setup() {
    const view = ref('board');
    const setView = (next: typeof view.value) => { view.value = next; };
    return () => (h(SegmentedControl, { value: view.value, onChange: setView, label: "View mode" }, { default: () => [
            h(SegmentedControlItem, { value: "board", label: "Board" }),
            h(SegmentedControlItem, { value: "list", label: "List" }),
            h(SegmentedControlItem, { value: "timeline", label: "Timeline" })
        ] }));
  },
});
</script>
