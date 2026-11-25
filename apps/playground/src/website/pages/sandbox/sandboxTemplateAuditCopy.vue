<script setup lang="ts">
import {Button, useClipboardCopy} from '@syntrofic/core';
const props = defineProps<{label: string; text: string}>();
const {copy, isCopied, isFailed} = useClipboardCopy({resetAfterMs: 1600, announce: 'Copied', announceFailure: 'Copy failed'});
</script>
<template>
  <Button variant="secondary" size="sm" :label="isCopied ? 'Copied' : isFailed ? 'Copy failed' : label"
    :on-click="() => { void copy(props.text); }" />
</template>
