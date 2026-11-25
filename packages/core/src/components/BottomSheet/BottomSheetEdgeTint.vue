<template>
  <div class="astryx-bottom-sheet__edge-tint" data-sheet-edge-tint="" aria-hidden="true" />
</template>

<style>
@layer astryx-base {
  /* WebKit samples the declared surface color at the viewport edge. */
  .astryx-bottom-sheet__edge-tint {
    position: fixed;
    inset-inline: 0;
    inset-block-end: 0;
    height: 12px;
    background-color: var(--color-background-surface);
    z-index: 2;
    pointer-events: none;
    mask-image: linear-gradient(transparent, transparent);
    -webkit-mask-image: linear-gradient(transparent, transparent);
  }
}
</style>
