<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SLink, SScrollableArea, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="460" max-width="100%" padding="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
      <SStack direction="horizontal" h-align="between" v-align="center">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0-5)">
          <SHeading :level="3">Workspace files</SHeading>
          <SText type="supporting">Recently opened</SText>
        </SStack>
        <SLink href="#files">View all</SLink>
      </SStack>
      <SScrollableArea axis="inline" role="region" label="Recently opened files" :full-bleed="true" padding-inline="var(--sy-astryx-spacing-4)" padding-block-start="var(--sy-astryx-spacing-0-5)" padding-block-end="var(--sy-astryx-spacing-4)">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Q3 launch brief</SText>
              <SText type="supporting" :max-lines="1">Edited 2 days ago</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Pricing rework</SText>
              <SText type="supporting" :max-lines="1">Edited 3 days ago</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Onboarding flow v4</SText>
              <SText type="supporting" :max-lines="1">Edited 4 days ago</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Support macros</SText>
              <SText type="supporting" :max-lines="1">Edited last week</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Brand refresh</SText>
              <SText type="supporting" :max-lines="1">Priya Raman</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Checkout audit</SText>
              <SText type="supporting" :max-lines="1">Tomas Lindqvist</SText>
            </SStack>
          </SCard>
          <SCard variant="muted" padding="var(--sy-astryx-spacing-3)" :width="170">
            <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
              <SText weight="medium" :max-lines="1">Partner deck</SText>
              <SText type="supporting" :max-lines="1">Ines Okafor</SText>
            </SStack>
          </SCard>
        </SStack>
      </SScrollableArea>
    </SStack>
  </SCard>
</template>
