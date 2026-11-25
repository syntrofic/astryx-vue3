<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, ref} from 'vue';
import {Tab, TabList} from '@syntrofic/core';

const StarIcon = (h("svg", {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    width: "100%",
    height: "100%"
}, [h("path", { d: "m8 1.5 2 4.1 4.5.7-3.3 3.2.8 4.5-4-2.1L4 14l.8-4.5-3.3-3.2 4.5-.7L8 1.5Z" })]));
const SelectedStarIcon = (h("svg", {
    viewBox: "0 0 16 16",
    fill: "currentColor",
    width: "100%",
    height: "100%"
}, [h("path", { d: "m8 1.5 2 4.1 4.5.7-3.3 3.2.8 4.5-4-2.1L4 14l.8-4.5-3.3-3.2 4.5-.7L8 1.5Z" })]));
export default defineComponent({
  name: "TabWithSelectedIcon",
  setup() {
    const value = ref('favorites');
    const setValue = (next: typeof value.value) => { value.value = next; };
    return () => (h(TabList, { value: value.value, onChange: setValue }, { default: () => [
            h(Tab, {
                value: "favorites",
                label: "Favorites",
                icon: StarIcon,
                selectedIcon: SelectedStarIcon
            }),
            h(Tab, { value: "recent", label: "Recent" })
        ] }));
  },
});
</script>
