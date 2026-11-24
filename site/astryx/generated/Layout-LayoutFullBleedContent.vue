<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SSection, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard width="100%" style="max-width: 400px">
    <SLayout>
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SHeading :level="4">Full Bleed Example</SHeading>
        </SLayoutHeader>
      </template>
      <template #content>
        <SLayoutContent padding="var(--sy-astryx-spacing-0)">
          <SSection variant="muted">
            <SText type="body">Section automatically escapes the parent container padding to fill edge-to-edge. Useful for wash backgrounds, tables, or images that need to span the full width.</SText>
          </SSection>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="Close" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: this view would close here&quot;})">Close</SButton>
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCard>
</template>
