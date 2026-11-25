<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Link} from '@syntrofic/core/Link';
import {VStack} from '@syntrofic/core/Stack';
</script>

<template>
  <VStack :gap="2">
    <Link href="https://github.com" is-external-link is-standalone>GitHub</Link>
    <Link href="https://developer.mozilla.org" is-external-link is-standalone>MDN Web Docs</Link>
    <Link href="https://react.dev" is-external-link has-underline is-standalone>React Documentation</Link>
  </VStack>
</template>
