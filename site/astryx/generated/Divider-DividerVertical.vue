<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SSection, SSeparator, SStack, SStackItem, SText } from '../../../src'

</script>

<template>
  <SSection variant="transparent" width="100%">
    <SCard>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" align="stretch">
        <SStackItem size="fill">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
            <SText type="label">Revenue</SText>
            <SText type="label">$24,500</SText>
            <SText type="supporting" color="secondary">+12% vs last month</SText>
          </SStack>
        </SStackItem>
        <SSeparator orientation="vertical" style="align-self: stretch; height: auto" />
        <SStackItem size="fill">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
            <SText type="label">Users</SText>
            <SText type="label">1,240</SText>
            <SText type="supporting" color="secondary">+8% vs last month</SText>
          </SStack>
        </SStackItem>
        <SSeparator orientation="vertical" style="align-self: stretch; height: auto" />
        <SStackItem size="fill">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
            <SText type="label">Conversion</SText>
            <SText type="label">3.2%</SText>
            <SText type="supporting" color="secondary">-0.5% vs last month</SText>
          </SStack>
        </SStackItem>
      </SStack>
    </SCard>
  </SSection>
</template>
