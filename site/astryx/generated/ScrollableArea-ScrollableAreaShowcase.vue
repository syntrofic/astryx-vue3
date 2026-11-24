<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SHeading, SScrollableArea, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="380" max-width="100%" padding="var(--sy-astryx-spacing-0)">
    <SScrollableArea axis="block" role="region" label="Workspace files" :height="300" padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0-5)">
          <SHeading :level="3">Workspace files</SHeading>
          <SText type="supporting">12 files across 3 sections</SText>
        </SStack>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SText type="label" color="secondary">Recently opened</SText>
          <SGrid :columns="2" gap="var(--sy-astryx-spacing-2)">
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Q3 launch brief</SText>
                <SText type="supporting" :max-lines="1">Edited 2 days ago</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Pricing rework</SText>
                <SText type="supporting" :max-lines="1">Edited 3 days ago</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Onboarding flow v4</SText>
                <SText type="supporting" :max-lines="1">Edited 4 days ago</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Support macros</SText>
                <SText type="supporting" :max-lines="1">Edited last week</SText>
              </SStack>
            </SCard>
          </SGrid>
        </SStack>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SText type="label" color="secondary">Shared with you</SText>
          <SGrid :columns="2" gap="var(--sy-astryx-spacing-2)">
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Brand refresh</SText>
                <SText type="supporting" :max-lines="1">Priya Raman</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Checkout audit</SText>
                <SText type="supporting" :max-lines="1">Tomas Lindqvist</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Partner deck</SText>
                <SText type="supporting" :max-lines="1">Ines Okafor</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Research synthesis</SText>
                <SText type="supporting" :max-lines="1">Mei Watanabe</SText>
              </SStack>
            </SCard>
          </SGrid>
        </SStack>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
          <SText type="label" color="secondary">Archived</SText>
          <SGrid :columns="2" gap="var(--sy-astryx-spacing-2)">
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">2025 roadmap</SText>
                <SText type="supporting" :max-lines="1">Archived in March</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Legacy pricing</SText>
                <SText type="supporting" :max-lines="1">Archived in March</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Old brand kit</SText>
                <SText type="supporting" :max-lines="1">Archived in January</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Beta feedback</SText>
                <SText type="supporting" :max-lines="1">Archived in January</SText>
              </SStack>
            </SCard>
          </SGrid>
        </SStack>
      </SStack>
    </SScrollableArea>
  </SCard>
</template>
