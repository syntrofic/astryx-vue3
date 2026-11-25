<script setup lang="ts">
import {Icon} from '@syntrofic/core/Icon';
import {Lightbox, useLightbox} from '@syntrofic/core/Lightbox';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import type {Attachment} from './inboxData';
import {inboxIcons} from './inboxIcons';

const props = defineProps<{attachments: Attachment[]}>();
const {lightboxProps, open} = useLightbox({
  get media() {
    return props.attachments.map(attachment => ({
      src: attachment.src,
      alt: `Attachment: ${attachment.name}`,
      caption: attachment.name,
    }));
  },
  hasZoom: true,
});
</script>

<template>
  <VStack :gap="2">
    <HStack :gap="1" v-align="center">
      <Icon :icon="inboxIcons.attach" size="sm" color="gray" />
      <Text type="supporting" color="secondary">
        {{ attachments.length }} {{ attachments.length === 1 ? 'attachment' : 'attachments' }}
      </Text>
    </HStack>
    <HStack :gap="2" wrap="wrap">
      <Thumbnail v-for="(attachment, index) in attachments" :key="attachment.id" :src="attachment.src"
        :alt="`Preview of ${attachment.name}`" :label="attachment.name" @click="open(index)" />
    </HStack>
    <Lightbox v-bind="lightboxProps" />
  </VStack>
</template>
