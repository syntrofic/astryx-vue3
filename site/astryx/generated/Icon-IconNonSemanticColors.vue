<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" wrap="wrap">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="blue" />
      <SText type="supporting">blue</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="red" />
      <SText type="supporting">red</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="green" />
      <SText type="supporting">green</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="gray" />
      <SText type="supporting">gray</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="cyan" />
      <SText type="supporting">cyan</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="teal" />
      <SText type="supporting">teal</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="yellow" />
      <SText type="supporting">yellow</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="orange" />
      <SText type="supporting">orange</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="pink" />
      <SText type="supporting">pink</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
      <SIcon name="search" color="purple" />
      <SText type="supporting">purple</SText>
    </SStack>
  </SStack>
</template>
