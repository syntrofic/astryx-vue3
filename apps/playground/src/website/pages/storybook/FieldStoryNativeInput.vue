<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<template>
  <input class="field-story-native-input" />
</template>
<style scoped>
.field-story-native-input {
  width: 100%;
  box-sizing: border-box;
  font-family: var(--font-family-body);
  font-size: 14px;
  padding-block: var(--spacing-2);
  padding-inline: var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-element);
  background-color: var(--color-background-surface);
  color: var(--color-text-primary);
  outline: none;
}
.field-story-native-input:focus {
  border-color: var(--color-accent);
}
</style>
