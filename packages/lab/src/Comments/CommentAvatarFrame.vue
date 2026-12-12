<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import {useTranslator} from '@syntrofic/core/i18n';
import type {CommentUser} from './types';

const props = defineProps<{user?: CommentUser}>();
const t = useTranslator();
const avatarUrl = computed(() => (props.user?.src ??
  (props.user && 'avatarUrl' in props.user && typeof props.user.avatarUrl === 'string'
    ? props.user.avatarUrl : undefined))?.trim() || undefined);
const avatarStyle = {
  width: 'var(--comment-avatar-size)',
  minWidth: 'var(--comment-avatar-size)',
  height: 'var(--comment-avatar-size)',
};
</script>

<template>
  <div v-if="user" class="astryx-comment-row__avatar" :data-avatar-shape="user.kind === 'agent' ? 'agent' : 'person'">
    <Thumbnail v-if="user.kind === 'agent' && avatarUrl" :src="avatarUrl"
      :alt="t('@astryx.comments.agentLogo', {name: user.name})" :xstyle="avatarStyle" />
    <Avatar v-else :name="user.name" :src="avatarUrl" :shape="user.kind === 'agent' ? 'rounded' : 'circle'"
      :size="32" :tooltip="false" :xstyle="avatarStyle" />
  </div>
  <div v-else aria-hidden="true" />
</template>

<style>
@layer astryx-base {
  .astryx-comment-row__avatar {
    position:relative; z-index:1; display:grid; place-items:center; overflow:hidden;
    width:var(--comment-avatar-size); height:var(--comment-avatar-size);
    border-radius:var(--radius-full); background:var(--color-background-card);
  }
  .astryx-comment-row__avatar[data-avatar-shape='agent'] { border-radius:var(--radius-element); }
}
</style>
