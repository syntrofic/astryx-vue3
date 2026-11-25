<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {FileInput} from '@syntrofic/core';

const value = ref<File | File[] | null>(null);
</script>

<template>
  <div style="width: 350px">
    <FileInput
      label="Resume"
      v-model:value="value"
      accept=".pdf,.docx"
      description="PDF or Word document, up to 5 MB"
      :max-size="5 * 1024 * 1024"
    />
  </div>
</template>
