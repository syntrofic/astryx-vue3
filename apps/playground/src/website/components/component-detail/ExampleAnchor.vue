<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue';
import {useRoute} from '../../router';

const props = defineProps<{id?: string}>();
const root = ref<HTMLElement | null>(null);
const {route} = useRoute();
let frame = 0;

function scrollIfTarget() {
  if (!props.id || route.value.section !== props.id) return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => root.value?.scrollIntoView({block: 'start'}));
}

onMounted(() => {
  scrollIfTarget();
  window.addEventListener('hashchange', scrollIfTarget);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener('hashchange', scrollIfTarget);
});
</script>

<template>
  <div :id="id" ref="root" class="cd-example-anchor">
    <slot />
  </div>
</template>

<style scoped>
.cd-example-anchor {
  width: 100%;
  scroll-margin-top: calc(var(--appshell-header-height, 48px) + 16px);
}
</style>
