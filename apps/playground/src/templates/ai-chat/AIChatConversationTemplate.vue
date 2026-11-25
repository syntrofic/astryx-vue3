<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ChatComposer, ChatComposerInput, ChatLayout} from '@syntrofic/core/Chat';
import {Dialog, DialogHeader} from '@syntrofic/core/Dialog';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {useClipboard} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {MoreMenu} from '@syntrofic/core/MoreMenu';
import {ResizeHandle, useResizable} from '@syntrofic/core/Resizable';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {shellIcon} from '../shared/shellIcons';
import ArtifactBody from './ArtifactBody.vue';
import ConversationThread from './ConversationThread.vue';
import {ARTIFACT_CONTENT, ARTIFACT_SUBTITLE, ARTIFACT_TITLE} from './conversationData';

const host = ref<HTMLElement | null>(null);
const composerMode = ref<'ask' | 'edit'>('ask');
const isArtifactOpen = ref(true);
const isArtifactDialogOpen = ref(false);
const {copy} = useClipboard({announce: 'Copied'});
const toast = useToast();
const artifact = useResizable({
  defaultSize: 640,
  minSize: 480,
  maxSize: 960,
  autoSaveId: 'ai-chat-artifact-panel',
});

function openArtifact(): void {
  if ((host.value?.offsetWidth ?? Infinity) <= 767) isArtifactDialogOpen.value = true;
  else isArtifactOpen.value = true;
}

function setDialogOpen(open: boolean): void {
  isArtifactDialogOpen.value = open;
}

function demo(body: string, uniqueID: string): void {
  toast({body, uniqueID});
}

async function copyDocument(): Promise<void> {
  const copied = await copy(ARTIFACT_CONTENT);
  demo(copied ? 'Copied' : 'Could not copy the document', 'copy');
}

function shareDocument(): void {
  demo('Demo: sharing would start here', 'share');
}

const versions = [
  {label: 'v2 (current)', onClick: () => demo('Demo: version 2 is already shown', 'v2')},
  {label: 'v1', onClick: () => demo('Demo: version 1 would open here', 'v1')},
];
const documentActions: DropdownMenuOption[] = [
  {type: 'section', title: 'Version', items: versions},
  {type: 'divider'},
  {label: 'Copy', icon: 'copy', onClick: copyDocument},
  {label: 'Share', icon: shellIcon('ShareIcon'), onClick: shareDocument},
];
const composerModes: DropdownMenuOption[] = [
  {label: 'Ask', onClick: () => { composerMode.value = 'ask'; }},
  {label: 'Edit', onClick: () => { composerMode.value = 'edit'; }},
];
</script>

<template>
  <div ref="host" class="ai-chat-template">
    <Layout height="fill">
      <template #content>
        <LayoutContent role="main" :padding="0">
          <VisuallyHidden as="h1">Chat</VisuallyHidden>
          <HStack height="100%">
            <VStack class="ai-chat-template__column" :class="{'ai-chat-template__column--split': isArtifactOpen}">
              <ChatLayout density="spacious" :style="{flex: 1, minHeight: 0}">
                <ConversationThread @open-artifact="openArtifact" />
                <template #composer>
                  <ChatComposer
                    :on-submit="() => demo('Demo: your message would send here', 'send')"
                    :placeholder="composerMode === 'ask' ? 'Ask anything...' : 'Describe your edit...'">
                    <template #input><ChatComposerInput /></template>
                    <template #header-actions>
                      <Button label="Mention" variant="ghost" size="sm" is-icon-only
                        @click="demo('Demo: a list of people to mention would open here', 'mention')">
                        <template #icon><Icon :icon="shellIcon('MentionIcon')" size="sm" /></template>
                      </Button>
                      <Button label="Attach" variant="ghost" size="sm" is-icon-only
                        @click="demo('Demo: a file picker would open here', 'attach')">
                        <template #icon><Icon icon="upload" size="sm" /></template>
                      </Button>
                    </template>
                    <template #footer-actions>
                      <DropdownMenu
                        :button="{label: composerMode === 'ask' ? 'Ask' : 'Edit', variant: 'ghost', size: 'sm'}"
                        :items="composerModes" />
                    </template>
                  </ChatComposer>
                </template>
              </ChatLayout>
            </VStack>
            <template v-if="isArtifactOpen">
              <ResizeHandle
                class="ai-chat-template__handle"
                direction="horizontal"
                :resizable="artifact.props"
                is-reversed
                pill-placement="start"
                has-divider
                label="Resize artifact panel" />
              <Card
                class="ai-chat-template__artifact"
                height="100%"
                variant="transparent"
                :style="{'--artifact-panel-width': `${artifact.size}px`}">
                <Toolbar label="Artifact actions" :dividers="['bottom']">
                  <template #start>
                    <HStack :gap="3" v-align="center">
                      <Icon :icon="shellIcon('DocumentIcon')" size="sm" color="secondary" />
                      <VStack :gap="0">
                        <Text type="label" weight="semibold">{{ ARTIFACT_TITLE }}</Text>
                        <Text type="supporting" color="secondary">{{ ARTIFACT_SUBTITLE }}</Text>
                      </VStack>
                    </HStack>
                  </template>
                  <template #end>
                    <DropdownMenu :button="{label: 'v2', variant: 'ghost', size: 'sm'}" :items="versions" />
                    <Button label="Copy" variant="ghost" size="sm" is-icon-only @click="copyDocument">
                      <template #icon><Icon icon="copy" size="sm" /></template>
                    </Button>
                    <Button label="Share" variant="ghost" size="sm" is-icon-only @click="shareDocument">
                      <template #icon><Icon :icon="shellIcon('ShareIcon')" size="sm" /></template>
                    </Button>
                    <Button label="Close document" variant="ghost" size="sm" is-icon-only @click="isArtifactOpen = false">
                      <template #icon><Icon icon="close" size="sm" /></template>
                    </Button>
                  </template>
                </Toolbar>
                <ArtifactBody />
              </Card>
            </template>
          </HStack>
        </LayoutContent>
      </template>
    </Layout>
    <Dialog :is-open="isArtifactDialogOpen" purpose="info" variant="fullscreen" :on-open-change="setDialogOpen">
      <Layout height="fill">
        <template #header>
          <DialogHeader :title="ARTIFACT_TITLE" :subtitle="ARTIFACT_SUBTITLE" has-divider :on-open-change="setDialogOpen">
            <template #end-content><MoreMenu label="Document actions" size="sm" :items="documentActions" /></template>
          </DialogHeader>
        </template>
        <template #content>
          <LayoutContent :padding="0"><ArtifactBody /></LayoutContent>
        </template>
      </Layout>
    </Dialog>
  </div>
</template>

<style scoped>
.ai-chat-template {
  height: 100dvh;
  width: 100%;
  container: artifact / inline-size;
}

.ai-chat-template__column {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 100%;
}

.ai-chat-template__handle {
  display: flex;
}

.ai-chat-template__column--split {
  padding-inline-end: var(--spacing-2);
}

.ai-chat-template__artifact {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: var(--artifact-panel-width);
  flex-shrink: 0;
}

@container artifact (max-width: 767px) {
  .ai-chat-template__handle,
  .ai-chat-template__artifact {
    display: none;
  }

  .ai-chat-template__column--split {
    padding-inline-end: 0;
  }
}
</style>
