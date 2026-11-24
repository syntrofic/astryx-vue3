<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SIcon, SSection, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
    <SSection variant="section" padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" h-align="center">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" h-align="center">
          <SText type="display-3">Pro Plan</SText>
          <SText type="body" color="secondary">Everything you need to scale your team.</SText>
        </SStack>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
            <SIcon name="template:24-solid:check" size="sm" />
            <SText type="body">10 team members</SText>
          </SStack>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
            <SIcon name="template:24-solid:check" size="sm" />
            <SText type="body">Unlimited projects</SText>
          </SStack>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
            <SIcon name="template:24-solid:check" size="sm" />
            <SText type="body">Priority support</SText>
          </SStack>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
            <SIcon name="template:24-solid:check" size="sm" />
            <SText type="body">Advanced analytics</SText>
          </SStack>
        </SStack>
      </SStack>
    </SSection>
    <SSection variant="muted" padding="var(--sy-astryx-spacing-6)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" h-align="center">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
          <SText type="display-3">$49</SText>
          <SText type="supporting" color="secondary">/ month</SText>
        </SStack>
        <SButton label="Upgrade" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: the upgrade would start here&quot;})" />
      </SStack>
    </SSection>
  </SStack>
</template>
