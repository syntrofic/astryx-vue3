<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Center, Switch, VStack} from '@syntrofic/core';
import {ref} from 'vue';

const terms = ref(false);
const sharing = ref(true);
const twoFactor = ref(true);
</script>

<template>
  <Center :width="400" max-width="100%">
    <VStack :gap="6" width="100%" style="max-width: 400px">
      <Switch
        label="Accept terms and conditions"
        v-model:value="terms"
        is-required
        :status="{type: 'error', message: 'You must accept the terms to continue'}"
      />
      <Switch
        label="Share usage data"
        description="Help us improve by sharing anonymous usage statistics"
        v-model:value="sharing"
        :status="{type: 'warning', message: 'This data may be shared with partners'}"
      />
      <Switch
        label="Two-factor authentication"
        v-model:value="twoFactor"
        :status="{type: 'success', message: 'Your account is now more secure'}"
      />
    </VStack>
  </Center>
</template>
