<template>
  <div class="sy-card">
    <div v-if="$slots.header" class="sy-card__header"><slot name="header" /></div>
    <div v-if="$slots.default" class="sy-card__body"><slot /></div>
    <div v-if="$slots.footer" class="sy-card__footer"><slot name="footer" /></div>
  </div>
</template>
