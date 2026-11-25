<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
withDefaults(defineProps<{size?: 'medium' | 'large'; label?: string}>(), {
  size: 'medium',
  label: 'Loading',
});

const spokes = Array.from({length: 8}, (_, index) => ({
  transform: 'rotate(' + index * 45 + 'deg)',
  animationDelay: ((((index - 6) % 8) + 8) % 8) * 100 - 800 + 'ms',
}));
</script>

<template>
  <span class="activity-indicator" :class="size" role="img" :aria-label="label">
    <span v-for="(style, index) in spokes" :key="index" class="activity-spoke" :style="style" />
  </span>
</template>

<style scoped>
.activity-indicator {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
}
.medium {
  width: 20px;
  height: 20px;
}
.large {
  width: 37px;
  height: 37px;
}
.activity-spoke {
  position: absolute;
  top: 0;
  border-radius: 9999px;
  background-color: light-dark(#3c3c43, #ebebf5);
  animation: spoke-opacity 0.8s linear infinite;
}
.medium .activity-spoke {
  left: 8.725px;
  width: 2.55px;
  height: 6.65px;
  transform-origin: 1.275px 10px;
}
.large .activity-spoke {
  left: 15px;
  width: 5px;
  height: 12px;
  transform-origin: 2.5px 17.5px;
}
@media (forced-colors: active) {
  .activity-spoke {
    background-color: CanvasText;
    forced-color-adjust: none;
  }
}
@keyframes spoke-opacity {
  0%, 6.24% {opacity: 0.51;}
  6.25%, 12.49% {opacity: 0.467;}
  12.5%, 18.74% {opacity: 0.424;}
  18.75%, 24.99% {opacity: 0.38;}
  25%, 31.24% {opacity: 0.337;}
  31.25%, 37.49% {opacity: 0.294;}
  37.5%, 43.74% {opacity: 0.251;}
  43.75%, 49.99% {opacity: 0.208;}
  50%, 100% {opacity: 0.165;}
}
</style>
