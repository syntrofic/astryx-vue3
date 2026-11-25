<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {computed, ref} from 'vue';
import PrototypeScrim from './PrototypeScrim.vue';
import {observePrototypeSize, usePrototypePresence} from './prototypeOverlay';

const props = withDefaults(defineProps<{
  open: boolean; anchorRect: {top: number; left: number; width: number; height: number} | null; width?: number;
}>(), {width: 240});
const emit = defineEmits<{close: []}>();
const {mounted, shown, exited} = usePrototypePresence(() => props.open);
const card = ref<HTMLElement | null>(null);
const host = computed(() => card.value?.parentElement ?? null);
const hostWidth = ref(390);
const hostHeight = ref(0);
const cardHeight = ref(0);
observePrototypeSize(host, element => {
  hostWidth.value = element.offsetWidth;
  hostHeight.value = element.offsetHeight;
});
observePrototypeSize(card, element => { cardHeight.value = element.offsetHeight; });
const below = computed(() => (props.anchorRect?.top ?? 0) + (props.anchorRect?.height ?? 0) + 8);
const above = computed(() => hostHeight.value - below.value < cardHeight.value && (props.anchorRect?.top ?? 0) - 8 > hostHeight.value - below.value);
const style = computed(() => ({
  top: (above.value ? Math.max(8, (props.anchorRect?.top ?? 0) - cardHeight.value - 8) : below.value) + 'px',
  left: Math.max(8, Math.min(props.anchorRect?.left ?? 0, hostWidth.value - props.width - 16)) + 'px',
  width: props.width + 'px',
  opacity: shown.value ? 1 : 0,
  transform: shown.value ? 'translateY(0) scale(1)' : `translateY(${above.value ? 4 : -4}px) scale(.98)`,
  transformOrigin: above.value ? 'bottom left' : 'top left',
}));
</script>

<template>
  <template v-if="mounted && anchorRect">
    <PrototypeScrim :shown="shown" transparent @click="$emit('close')" />
    <div ref="card" class="prototype-popover" :style="style" @transitionend.self="exited"><slot /></div>
  </template>
</template>

<style scoped>
.prototype-popover { position: absolute; z-index: 11; background: var(--color-background-popover); border-radius: var(--radius-container); box-shadow: var(--shadow-high); border: 1px solid var(--color-border); padding: 12px; transition: opacity .16s ease, transform .16s ease; }
</style>
