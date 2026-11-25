<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Link} from '@syntrofic/core/Link';
import {HStack} from '@syntrofic/core/Stack';
</script>

<template>
  <HStack :gap="4" v-align="center">
    <Link href="#" tooltip="Configure your account settings" is-standalone>Settings</Link>
    <Link href="#" tooltip="View and edit your profile" is-standalone>Profile</Link>
    <Link href="#" tooltip="Get help and support" color="secondary" is-standalone>Help</Link>
  </HStack>
</template>
