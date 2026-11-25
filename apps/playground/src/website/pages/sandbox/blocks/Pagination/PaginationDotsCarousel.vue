<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Avatar, Card, Icon, Pagination, Stack, Text} from '@syntrofic/core';
import StarIcon from './PaginationBlockStarIcon.vue';

const REVIEWS = [
  {
    name: 'Jeannie Grant',
    date: 'June 01, 2025',
    stars: 5,
    quote:
      'A thorough report was done on our financial situation. Better deals were found and processed on our behalf, which took a lot of stress away.',
  },
  {
    name: 'Derval Russell',
    date: 'November 09, 2025',
    stars: 5,
    quote:
      'I have been a client for 8 years now and have always found the advice provided excellent. They take the time to explain things clearly.',
  },
  {
    name: 'Claire Dawson',
    date: 'October 15, 2025',
    stars: 5,
    quote:
      'Constantly professional and concise. Our mortgage process was smooth from start to finish thanks to their dedicated team.',
  },
  {
    name: 'Marcus Webb',
    date: 'September 22, 2025',
    stars: 4,
    quote:
      'Great service overall. The team was responsive and knowledgeable. Would definitely recommend to anyone looking for solid financial advice.',
  },
];

const page = ref(1);
const review = computed(() => REVIEWS[page.value - 1] ?? REVIEWS[0]!);
</script>

<template>
  <Stack direction="vertical" :gap="3" style="max-width: 480px; width: 100%">
    <Card :padding="5">
      <Stack direction="vertical" :gap="3">
        <Stack direction="horizontal" :gap="0">
          <Icon v-for="star in review.stars" :key="star" :icon="StarIcon" size="sm" color="warning" />
        </Stack>
        <Text type="body">{{ review.quote }}</Text>
        <Stack direction="horizontal" :gap="3" v-align="center" h-align="start">
          <Avatar :name="review.name" size="md" />
          <Stack direction="vertical" :gap="0">
            <Text type="supporting" weight="bold">{{ review.name }}</Text>
            <Text type="supporting" color="secondary">{{ review.date }}</Text>
          </Stack>
        </Stack>
      </Stack>
    </Card>
    <Pagination :page="page" :on-change="next => page = next" :total-pages="REVIEWS.length" variant="dots"
      style="justify-content: center; padding-top: 4px" />
  </Stack>
</template>
