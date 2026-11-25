<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {ArrowRightIcon} from '../shared/arrowRightIcon';
import {money} from '../shared/checkoutData';
import GalleryPhoto from '../shared/GalleryPhoto.vue';
import {PRODUCTS} from '../shared/productData';
</script>

<template>
  <Layout height="fill" :content-width="1200">
    <template #content>
      <LayoutContent role="region" aria-label="Product gallery" :padding="6">
        <VStack :gap="6">
          <Grid :columns="{minWidth: 280, max: 2}" :gap="4" align="start">
            <Heading :level="1">Make every day a little more delightful, one small detail at a time.</Heading>
            <VStack :gap="3" h-align="start">
              <Text type="body">
                We believe the smallest details are the ones that matter most. A little color, a thoughtful touch, a
                moment that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.
              </Text>
              <Button label="Get started" variant="primary" href="#" @click.prevent>
                <template #end-content><Icon :icon="ArrowRightIcon" color="inherit" class="product-gallery__arrow" /></template>
              </Button>
            </VStack>
          </Grid>
          <Grid :columns="{minWidth: 300, max: 3}" :gap="6">
            <VStack v-for="product in PRODUCTS" :key="product.id" :gap="3">
              <Card :padding="0">
                <GalleryPhoto :ratio="1" :src="product.image" :alt="product.name" />
              </Card>
              <VStack :gap="1">
                <Heading :level="2">{{ product.name }}</Heading>
                <Text type="body" color="secondary" :max-lines="2">{{ product.description }}</Text>
                <Text type="large" weight="bold">{{ money(product.price) }}</Text>
              </VStack>
            </VStack>
          </Grid>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.product-gallery__arrow:dir(rtl) { transform: scaleX(-1); }
</style>
