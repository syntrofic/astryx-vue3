<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Icon, Stack, Text, ToggleButton} from '@syntrofic/core';
import {h} from 'vue';
import {StarIcon as StarOutline, SolidStarIcon as StarSolid} from './toggleBlockIcons';

const keepState = () => {};
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Default
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :pressed-icon="h(Icon, {icon: StarSolid})"
          :is-pressed="false"
          :on-pressed-change="keepState"
        />
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :pressed-icon="h(Icon, {icon: StarSolid})"
          :is-pressed="false"
          :on-pressed-change="keepState"
          is-icon-only
        />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Pressed
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :pressed-icon="h(Icon, {icon: StarSolid})"
          :is-pressed="true"
          :on-pressed-change="keepState"
        />
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :pressed-icon="h(Icon, {icon: StarSolid})"
          :is-pressed="true"
          :on-pressed-change="keepState"
          is-icon-only
        />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Disabled
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :is-pressed="false"
          :on-pressed-change="keepState"
          is-disabled
        />
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :is-pressed="false"
          :on-pressed-change="keepState"
          is-icon-only
          is-disabled
        />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Loading
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :is-pressed="false"
          :on-pressed-change="keepState"
          is-loading
        />
        <ToggleButton
          label="Favorite"
          :icon="h(Icon, {icon: StarOutline})"
          :is-pressed="false"
          :on-pressed-change="keepState"
          is-icon-only
          is-loading
        />
      </Stack>
    </Stack>
  </Stack>
</template>
