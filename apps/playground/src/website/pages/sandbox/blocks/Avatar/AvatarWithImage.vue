<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import amiPenaImage from './assets/DATA-Ami-Pena.png';
import anaThomasImage from './assets/DATA-Ana-Thomas.png';
import danielaGimenezImage from './assets/DATA-Daniela-Gimenez.png';
import gabrielaFernandezImage from './assets/DATA-Gabriela-Fernandez.png';
import {Avatar} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
</script>

<template>
  <Stack direction="horizontal" :gap="4" v-align="center">
    <Avatar :src="amiPenaImage" name="Ami Pena" size="xsm" />
    <Avatar :src="anaThomasImage" name="Ana Thomas" size="md" />
    <Avatar :src="danielaGimenezImage" name="Daniela Gimenez" size="lg" />
    <Avatar :src="gabrielaFernandezImage" name="Gabriela Fernandez" size="xl" />
  </Stack>
</template>
