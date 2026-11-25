<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Card, Text, focusOutlineStyles, interactionOverlayStyles, usePressFeedback} from '@syntrofic/core';

const pressable = usePressFeedback();
const faceUp = ref(true);
const crown = 'M3 15 L4 6 L9 10.5 L12 4 L15 10.5 L20 6 L21 15 Z';
function flip(): void { faceUp.value = !faceUp.value; }
function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  flip();
}
</script>

<template>
  <div class="demo">
    <Card
      v-bind="pressable"
      :class="[interactionOverlayStyles.backgroundImage, focusOutlineStyles.focusVisible]"
      :width="120"
      :padding="1"
      role="button"
      tabindex="0"
      aria-label="Flip card"
      :aria-pressed="!faceUp"
      @click="flip"
      @keydown="onKeydown"
    >
      <span v-if="faceUp" class="playing-card face" role="img" aria-label="Queen of hearts">
        <span class="corner corner-start" aria-hidden="true"><span>Q</span><span>♥</span></span>
        <span class="court" aria-hidden="true">
          <span v-for="half in 2" :key="half" class="court-half" :class="{'upside-down': half === 2}">
            <svg viewBox="0 0 24 16"><path :d="crown" fill="currentColor" /></svg>
            <span class="court-rank">Q<span>♥</span></span>
          </span>
        </span>
        <span class="corner corner-end" aria-hidden="true"><span>Q</span><span>♥</span></span>
      </span>
      <span v-else class="playing-card" role="img" aria-label="Card back"><span class="card-back" /></span>
    </Card>
    <Text type="supporting" color="secondary" class="hint">
      Press and hold the card to see the press; tap, click, Enter or Space to flip it.
    </Text>
  </div>
</template>

<style scoped>
.demo { display: flex; flex-direction: column; align-items: center; gap: var(--spacing-3); }
.hint { max-inline-size: 40ch; text-align: center; text-wrap: balance; }
.playing-card { position: relative; display: block; aspect-ratio: 5 / 7; inline-size: 100%; container-type: inline-size; user-select: none; }
.face { color: var(--color-text-red); font-family: var(--font-family-heading); }
.corner { position: absolute; display: flex; flex-direction: column; align-items: center; min-inline-size: 12cqi; line-height: 1; }
.corner span:first-child { font-size: 14cqi; font-weight: var(--font-weight-semibold); letter-spacing: -.05em; }
.corner span:last-child { font-size: 12cqi; }
.corner-start { top: 3cqi; left: 3cqi; }
.corner-end { bottom: 3cqi; right: 3cqi; transform: rotate(180deg); }
.court { position: absolute; inset: 13% 17%; display: grid; grid-template-rows: 1fr 1fr; border: 1px solid currentColor; border-radius: var(--radius-inner); background: var(--color-background-red); overflow: hidden; }
.court-half { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1cqi; padding-block-start: 2cqi; }
.court-half svg { inline-size: 28cqi; block-size: auto; }
.upside-down { rotate: 180deg; }
.court-rank { display: flex; align-items: baseline; gap: 1cqi; font-size: 22cqi; font-weight: var(--font-weight-semibold); line-height: 1; }
.court-rank span { font-size: 14cqi; }
.card-back {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-inner);
  background-color: var(--color-accent);
  background-image: repeating-linear-gradient(45deg, transparent 0 3cqi, color-mix(in srgb, var(--color-on-accent) 22%, transparent) 3cqi 4cqi), repeating-linear-gradient(-45deg, transparent 0 3cqi, color-mix(in srgb, var(--color-on-accent) 22%, transparent) 3cqi 4cqi);
  box-shadow: inset 0 0 0 4cqi var(--color-accent), inset 0 0 0 5cqi var(--color-on-accent);
}
</style>
