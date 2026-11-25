<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {FieldLabel, VStack} from '@syntrofic/core';
import LockIcon from './FieldLabelBlockLockIcon.vue';
</script>

<template>
  <VStack :gap="4">
    <FieldLabel label="Email address" input-i-d="email-input" is-required />
    <FieldLabel
      label="Phone number"
      input-i-d="phone-input"
      is-optional
      description="Include country code for international numbers"
    />
    <FieldLabel
      label="API key"
      input-i-d="api-input"
      label-tooltip="Your API key can be found in the developer settings"
      :label-icon="LockIcon"
    />
    <FieldLabel label="Disabled field" input-i-d="disabled-input" is-disabled />
  </VStack>
</template>
