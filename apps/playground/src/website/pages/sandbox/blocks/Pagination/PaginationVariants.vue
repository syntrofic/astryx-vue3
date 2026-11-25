<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Pagination, Stack} from '@syntrofic/core';

const pagesPage = ref(3);

const countPage = ref(2);

const compactPage = ref(5);

const dotsPage = ref(3);
</script>

<template>
  <Stack direction="vertical" :gap="5" h-align="center" style="width: 100%">
    <Pagination
      label="Dots pagination"
      :page="dotsPage" :on-change="next => dotsPage = next"
      :total-pages="8"
      variant="dots"
    />
    <Pagination
      label="Compact pagination"
      :page="compactPage" :on-change="next => compactPage = next"
      :total-pages="10"
      variant="compact"
    />
    <Pagination
      label="Count pagination"
      :page="countPage" :on-change="next => countPage = next"
      :total-items="200"
      :page-size="20"
      variant="count"
    />
    <Pagination
      label="Pages pagination"
      :page="pagesPage" :on-change="next => pagesPage = next"
      :total-items="200"
      :page-size="10"
      variant="pages"
    />
  </Stack>
</template>
