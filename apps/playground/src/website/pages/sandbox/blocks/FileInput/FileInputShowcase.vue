<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {FileInput} from '@syntrofic/core';

const value = ref<File | File[] | null>(null);
</script>

<template>
  <div style="width: 350px">
    <FileInput
      label="Upload file"
      v-model:value="value"
      placeholder="Drag files here or click to browse"
    />
  </div>
</template>
