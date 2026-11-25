<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Icon, Stack, Text, ToggleButton} from '@syntrofic/core';
import {h, reactive} from 'vue';
import {BoldIcon, ItalicIcon, UnderlineIcon, StrikethroughIcon, LinkIcon, StarIcon, BookmarkIcon, HeartIcon, BellIcon as NotificationIcon, SolidBoldIcon as BoldSolid, SolidItalicIcon as ItalicSolid, SolidUnderlineIcon as UnderlineSolid, SolidStarIcon as StarSolid, SolidBookmarkIcon as BookmarkSolid, SolidHeartIcon as HeartSolid} from './toggleBlockIcons';

const toolbar = reactive({
  bold: true,
  italic: false,
  underline: true,
  strikethrough: false,
  link: false,
});
function toggleToolbar(key: keyof typeof toolbar) {
  toolbar[key] = !toolbar[key];
}

const reactions = reactive({
  star: false,
  heart: false,
  bookmark: true,
  bell: false,
});
function toggleReaction(key: keyof typeof reactions) {
  reactions[key] = !reactions[key];
}
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Toolbar
      </Text>
      <Stack direction="horizontal" :gap="1">
        <ToggleButton
          label="Bold"
          :icon="h(Icon, {icon: BoldIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: BoldSolid, color: 'accent'})"
          :is-pressed="toolbar.bold"
          @pressed-change="toggleToolbar('bold')"
          is-icon-only
        />
        <ToggleButton
          label="Italic"
          :icon="h(Icon, {icon: ItalicIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: ItalicSolid, color: 'accent'})"
          :is-pressed="toolbar.italic"
          @pressed-change="toggleToolbar('italic')"
          is-icon-only
        />
        <ToggleButton
          label="Underline"
          :icon="h(Icon, {icon: UnderlineIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: UnderlineSolid, color: 'accent'})"
          :is-pressed="toolbar.underline"
          @pressed-change="toggleToolbar('underline')"
          is-icon-only
        />
        <ToggleButton
          label="Strikethrough"
          :icon="h(Icon, {icon: StrikethroughIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: StrikethroughIcon, color: 'accent'})"
          :is-pressed="toolbar.strikethrough"
          @pressed-change="toggleToolbar('strikethrough')"
          is-icon-only
        />
        <ToggleButton
          label="Link"
          :icon="h(Icon, {icon: LinkIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: LinkIcon, color: 'accent'})"
          :is-pressed="toolbar.link"
          @pressed-change="toggleToolbar('link')"
          is-icon-only
        />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Reactions
      </Text>
      <Stack direction="horizontal" :gap="2">
        <ToggleButton
          label="Star"
          :icon="h(Icon, {icon: StarIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: StarSolid, color: 'yellow'})"
          :is-pressed="reactions.star"
          @pressed-change="toggleReaction('star')"
          is-icon-only
        />
        <ToggleButton
          label="Like"
          :icon="h(Icon, {icon: HeartIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: HeartSolid, color: 'red'})"
          :is-pressed="reactions.heart"
          @pressed-change="toggleReaction('heart')"
          is-icon-only
        />
        <ToggleButton
          label="Save"
          :icon="h(Icon, {icon: BookmarkIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: BookmarkSolid, color: 'blue'})"
          :is-pressed="reactions.bookmark"
          @pressed-change="toggleReaction('bookmark')"
          is-icon-only
        />
        <ToggleButton
          label="Follow"
          :icon="h(Icon, {icon: NotificationIcon, color: 'secondary'})"
          :pressed-icon="h(Icon, {icon: NotificationIcon, color: 'accent'})"
          :is-pressed="reactions.bell"
          @pressed-change="toggleReaction('bell')"
          is-icon-only
        />
      </Stack>
    </Stack>
  </Stack>
</template>
