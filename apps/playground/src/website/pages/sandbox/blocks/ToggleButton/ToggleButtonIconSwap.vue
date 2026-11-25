<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Icon, Stack, Text, ToggleButton} from '@syntrofic/core';
import {h, ref} from 'vue';
import {StarIcon as StarOutline, BookmarkIcon as BookmarkOutline, BellIcon as NotificationIcon, BellSlashIcon as NotificationOffIcon, SolidStarIcon as StarSolid, SolidBookmarkIcon as BookmarkSolid} from './toggleBlockIcons';

const isFavorited = ref(false);

const isBookmarked = ref(true);

const isMuted = ref(false);
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Text type="supporting" color="secondary">
      Outline → solid icon swap on press
    </Text>
    <Stack direction="horizontal" :gap="3" v-align="center">
      <ToggleButton
        label="Favorite"
        :icon="h(Icon, {icon: StarOutline})"
        :pressed-icon="h(Icon, {icon: StarSolid})"
        :is-pressed="isFavorited"
        @pressed-change="isFavorited = $event"
        is-icon-only
      />
      <ToggleButton
        label="Bookmark"
        :icon="h(Icon, {icon: BookmarkOutline})"
        :pressed-icon="h(Icon, {icon: BookmarkSolid})"
        :is-pressed="isBookmarked"
        @pressed-change="isBookmarked = $event"
        is-icon-only
      />
      <ToggleButton
        :label="isMuted ? 'Unmute notifications' : 'Mute notifications'"
        :icon="h(Icon, {icon: NotificationIcon})"
        :pressed-icon="h(Icon, {icon: NotificationOffIcon})"
        :is-pressed="isMuted"
        @pressed-change="isMuted = $event"
        is-icon-only
      />
    </Stack>
  </Stack>
</template>
