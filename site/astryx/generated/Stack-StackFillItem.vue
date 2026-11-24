<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SButton, SStack, SStackItem, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" width="100%" style="max-width: 300px">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SStackItem size="static">
        <SAvatar name="Olivia Chen" size="md" />
      </SStackItem>
      <SStackItem size="fill">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
          <SText type="body" weight="bold">Olivia Chen</SText>
          <SText type="supporting" color="secondary">Engineering Lead</SText>
        </SStack>
      </SStackItem>
      <SStackItem size="static">
        <SButton label="View" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: this profile would open here&quot;})" />
      </SStackItem>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SStackItem size="static">
        <SAvatar name="Marcus Rivera" size="md" />
      </SStackItem>
      <SStackItem size="fill">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
          <SText type="body" weight="bold">Marcus Rivera</SText>
          <SText type="supporting" color="secondary">Product Designer</SText>
        </SStack>
      </SStackItem>
      <SStackItem size="static">
        <SButton label="View" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: this profile would open here&quot;})" />
      </SStackItem>
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="center">
      <SStackItem size="static">
        <SAvatar name="Aisha Patel" size="md" />
      </SStackItem>
      <SStackItem size="fill">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
          <SText type="body" weight="bold">Aisha Patel</SText>
          <SText type="supporting" color="secondary">Marketing Manager</SText>
        </SStack>
      </SStackItem>
      <SStackItem size="static">
        <SButton label="View" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: this profile would open here&quot;})" />
      </SStackItem>
    </SStack>
  </SStack>
</template>
