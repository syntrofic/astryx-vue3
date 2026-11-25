<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core';

const isLoading = ref(false);
const keepOpen = () => {};
async function revoke() {
  isLoading.value = true;
  await new Promise(resolve => setTimeout(resolve, 2000));
  isLoading.value = false;
}
</script>

<template>
  <AlertDialog is-open is-inline :on-open-change="keepOpen" title="Revoke access?"
    description="This user will immediately lose access to all shared resources."
    action-label="Revoke" :is-action-loading="isLoading" :on-action="revoke" />
</template>
