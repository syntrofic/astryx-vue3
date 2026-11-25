<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h, onBeforeUnmount, ref} from 'vue';
import {HStack, Icon, IconButton} from '@syntrofic/core';

export default defineComponent({
  name: "IconButtonLoadingToggle",
  setup() {
    const loadingId = ref<string | null>(null);
    const setLoadingId = (next: string | null) => { loadingId.value = next; };
    let loadingTimer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(loadingTimer));
    function handleClick(id: string) {
        setLoadingId(id);
        clearTimeout(loadingTimer);
        loadingTimer = setTimeout(() => setLoadingId(null), 1500);
    }
    return () => (h(HStack, { gap: 2 }, { default: () => [
            h(IconButton, {
                label: "Copy",
                icon: h(Icon, { icon: "copy", color: "inherit" }),
                variant: "primary",
                isLoading: loadingId.value === 'copy',
                onClick: () => handleClick('copy')
            }),
            h(IconButton, {
                label: "Search",
                icon: h(Icon, { icon: "search", color: "inherit" }),
                isLoading: loadingId.value === 'search',
                onClick: () => handleClick('search')
            }),
            h(IconButton, {
                label: "Close",
                icon: h(Icon, { icon: "close", color: "inherit" }),
                variant: "ghost",
                isLoading: loadingId.value === 'close',
                onClick: () => handleClick('close')
            })
        ] }));
  },
});
</script>
