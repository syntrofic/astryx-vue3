<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
defineProps<{tablet?: boolean; tall?: boolean}>();
</script>

<template>
  <div class="prototype-frame" :class="{'prototype-frame--tablet': tablet, 'prototype-frame--tall': tablet && tall}">
    <div class="prototype-frame__screen">
      <div class="prototype-frame__status" aria-hidden="true">
        <span>9:41</span>
        <div>
          <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
            <rect x="0" y="7" width="3" height="4" rx="1" />
            <rect x="4.5" y="5" width="3" height="6" rx="1" />
            <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
            <rect x="13.5" y="0" width="3" height="11" rx="1" />
          </svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none" stroke="currentColor">
            <rect x="1" y="1" width="19" height="10" rx="2.5" opacity="0.5" />
            <rect x="2.5" y="2.5" width="14" height="7" rx="1.2" fill="currentColor" stroke="none" />
            <rect x="21" y="4" width="2" height="4" rx="1" fill="currentColor" stroke="none" />
          </svg>
        </div>
      </div>
      <slot />
      <div class="prototype-frame__home" aria-hidden="true"><span /></div>
    </div>
  </div>
</template>

<style scoped>
.prototype-frame {
  box-sizing: border-box;
  width: min(390px, 92vw);
  height: min(812px, calc(100vh - 132px));
  padding: 12px;
  border-radius: 52px;
  background: linear-gradient(160deg, #2a2a2e, #0c0c0e);
  box-shadow: 0 30px 70px rgba(0,0,0,.35), 0 0 0 2px rgba(255,255,255,.04);
  flex-shrink: 0;
}
.prototype-frame--tablet { width: min(900px, 100%); height: auto; aspect-ratio: 1.4 / 1; padding: 16px; border-radius: 34px; }
.prototype-frame--tall { aspect-ratio: 1.05 / 1; }
.prototype-frame__screen { position: relative; width: 100%; height: 100%; border-radius: 40px; overflow: hidden; background: var(--color-background-body); display: flex; flex-direction: column; isolation: isolate; }
.prototype-frame--tablet .prototype-frame__screen { border-radius: 22px; }
.prototype-frame__status, .prototype-frame__home { position: relative; z-index: 12; flex-shrink: 0; display: flex; align-items: center; pointer-events: none; }
.prototype-frame__status { height: 44px; justify-content: space-between; padding-inline: 22px; color: var(--color-text-primary); font-size: 14px; font-weight: 600; }
.prototype-frame__status div { display: flex; align-items: center; gap: 6px; }
.prototype-frame__home { justify-content: center; height: 22px; }
.prototype-frame__home span { width: 134px; height: 5px; border-radius: 999px; background: var(--color-text-primary); opacity: .35; }
</style>
