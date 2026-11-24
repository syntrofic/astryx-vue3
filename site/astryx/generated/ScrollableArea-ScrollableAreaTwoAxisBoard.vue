<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SScrollableArea, SStack, SText } from '../../../src'

</script>

<template>
  <SCard :width="420" max-width="100%" padding="var(--sy-astryx-spacing-0)">
    <SScrollableArea axis="both" role="region" label="Workspace board" :height="300" padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-0-5)">
          <SHeading :level="3">Workspace board</SHeading>
          <SText type="supporting">16 files across 4 sections</SText>
        </SStack>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-3)" v-align="start">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" :width="180">
            <SText type="label" color="secondary">Recently opened</SText>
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
          </SStack>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" :width="180">
            <SText type="label" color="secondary">Shared with you</SText>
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
          </SStack>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" :width="180">
            <SText type="label" color="secondary">Templates</SText>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Weekly report</SText>
                <SText type="supporting" :max-lines="1">Used 24 times</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Launch checklist</SText>
                <SText type="supporting" :max-lines="1">Used 18 times</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Design review</SText>
                <SText type="supporting" :max-lines="1">Used 11 times</SText>
              </SStack>
            </SCard>
            <SCard variant="muted" padding="var(--sy-astryx-spacing-3)">
              <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
                <SText weight="medium" :max-lines="1">Retro board</SText>
                <SText type="supporting" :max-lines="1">Used 9 times</SText>
              </SStack>
            </SCard>
          </SStack>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" :width="180">
            <SText type="label" color="secondary">Archived</SText>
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
          </SStack>
        </SStack>
      </SStack>
    </SScrollableArea>
  </SCard>
</template>
