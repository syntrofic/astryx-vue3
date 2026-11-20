<template>
  <div class="sy-input-group">
    <span v-if="$slots.start" class="sy-input-group__affix"><slot name="start" /></span>
    <div class="sy-input-group__control"><slot /></div>
    <span v-if="$slots.end" class="sy-input-group__affix"><slot name="end" /></span>
  </div>
</template>
