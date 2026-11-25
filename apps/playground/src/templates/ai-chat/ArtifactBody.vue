<script setup lang="ts">
import {Markdown} from '@syntrofic/core/Markdown';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Heading} from '@syntrofic/core/Text';
import {ARTIFACT_CONTENT, ARTIFACT_TITLE} from './conversationData';
</script>

<template>
  <Section variant="transparent" style="flex: 1; overflow-y: auto">
    <VStack :gap="2" style="max-width: 720px; margin-inline: auto">
      <Heading :level="1" :accessibility-level="2">{{ ARTIFACT_TITLE }}</Heading>
      <Markdown :children="ARTIFACT_CONTENT" />
    </VStack>
  </Section>
</template>
