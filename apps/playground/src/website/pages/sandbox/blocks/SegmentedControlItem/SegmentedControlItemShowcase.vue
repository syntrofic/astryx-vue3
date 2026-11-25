<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Center, Icon, SegmentedControl, SegmentedControlItem} from '@syntrofic/core';

export default defineComponent({
  name: "SegmentedControlItemShowcase",
  setup() {
    const view = ref('board');
    const setView = (next: typeof view.value) => { view.value = next; };
    return () => (h(Center, null, { default: () => [h(SegmentedControl, { value: view.value, onChange: setView, label: "View mode" }, { default: () => [
                    h(SegmentedControlItem, { value: "board", label: "Board", icon: h(Icon, { icon: "viewColumns" }) }),
                    h(SegmentedControlItem, { value: "list", label: "List", icon: h(Icon, { icon: "menu" }) }),
                    h(SegmentedControlItem, { value: "timeline", label: "Timeline", icon: h(Icon, { icon: "calendar" }) }),
                    h(SegmentedControlItem, {
                        value: "chart",
                        label: "Chart",
                        icon: h(Icon, { icon: "arrowsUpDown" }),
                        isDisabled: true
                    })
                ] })] }));
  },
});
</script>
