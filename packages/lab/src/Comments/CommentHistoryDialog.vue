<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, inject, shallowRef} from 'vue';
import {Banner} from '@syntrofic/core/Banner';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {HStack, Layout, LayoutContent, VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useBusyAnnouncement} from '@syntrofic/core/composables';
import {useTranslator} from '@syntrofic/core/i18n';
import CommentMarkdown from './CommentMarkdown.vue';
import {threadLayerClass} from './threadLayer';
import type {CommentData, CommentThreadSharedProps, CommentVersion} from './types';

const layerClass = inject(threadLayerClass, undefined);
const props = defineProps<{
  comment: CommentData;
  host: CommentThreadSharedProps;
  versions: readonly CommentVersion[];
  isLoading: boolean;
  error?: string;
  onClose: () => void;
}>();
const t = useTranslator();
const HistoryStatus = defineComponent({
  setup(_, {slots}) {
    const alertSlot = shallowRef<HTMLElement | null>(null);
    useBusyAnnouncement(
      () => props.isLoading && alertSlot.value?.ownerDocument.readyState === 'complete',
      () => t('@astryx.comments.historyLoading'),
      alertSlot,
    );
    return () => h('div', {role: 'alert', ref: alertSlot}, slots.default?.());
  },
});
function handleOpenChange(isOpen: boolean) {
  if (!isOpen) props.onClose();
}
</script>

<template>
  <Dialog is-open purpose="info" :class-name="layerClass" @open-change="handleOpenChange">
    <Layout height="auto">
      <template #header>
        <DialogHeader :title="t('@astryx.comments.historyTitle')" :subtitle="t('@astryx.comments.historySubtitle', {name: comment.author.name})"
          has-divider :onOpenChange="handleOpenChange" />
      </template>
      <template #content>
        <LayoutContent>
          <HistoryStatus>
            <Banner v-if="error && !isLoading" status="error" :title="t('@astryx.comments.historyFailed')" :description="error" container="section" />
          </HistoryStatus>
          <span v-if="isLoading" class="astryx-comments__history-loading">
            <Spinner size="lg" aria-hidden="true" />
            <Text type="body" weight="bold">{{ t('@astryx.comments.historyLoading') }}</Text>
          </span>
          <template v-else-if="!error">
            <EmptyState v-if="versions.length === 0" :title="t('@astryx.comments.historyEmptyTitle')"
              :description="t('@astryx.comments.historyEmptyDescription')" is-compact />
            <VStack v-else :gap="3">
              <Section v-for="version in versions" :key="version.id" :variant="version.isCurrent ? 'muted' : 'transparent'" :padding="2">
                <VStack :gap="1.5">
                  <HStack :gap="1" align="center" wrap="wrap">
                    <Timestamp :value="version.editedAt" format="date_time" />
                    <Text v-if="version.author" type="supporting" color="secondary">
                      {{ t('@astryx.comments.versionAuthor', {name: version.author.name}) }}
                    </Text>
                    <Text v-if="version.isCurrent" type="supporting" weight="semibold">{{ t('@astryx.comments.currentVersion') }}</Text>
                  </HStack>
                  <component :is="() => host.renderVersionBody?.(version)" v-if="host.renderVersionBody" />
                  <CommentMarkdown v-else :body="version.body" :agents="host.agentCommands" :plugins="host.markdownPlugins"
                    :inline-plugins="host.markdownInlinePlugins" />
                </VStack>
              </Section>
            </VStack>
          </template>
        </LayoutContent>
      </template>
    </Layout>
  </Dialog>
</template>

<style>
@layer astryx-base {
  .astryx-comments__history-loading {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: var(--spacing-2);
  }
}
</style>
