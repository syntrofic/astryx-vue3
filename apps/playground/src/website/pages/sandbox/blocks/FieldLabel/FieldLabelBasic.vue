<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {FieldLabel, VStack} from '@syntrofic/core';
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
  </VStack>
</template>
