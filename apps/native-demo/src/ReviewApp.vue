<script setup lang="ts">
import { $navigateTo } from 'nativescript-vue'
import { SNativeButton, SNativeProvider, SNativeText } from '@syntrofic/ui-native'
import ReviewScene from './ReviewScene.vue'
import { reviews, type ReviewID } from './review-items'

function open(id: ReviewID) {
  void $navigateTo(ReviewScene, { props: { id } })
}
</script>

<template>
  <Frame>
    <Page>
      <ActionBar title="Syntrofic UI Native" />
      <SNativeProvider>
        <ScrollView>
          <StackLayout padding="16">
            <SNativeText text="组件验收" size="headline" heading marginBottom="12" />
            <SNativeButton
              v-for="item in reviews"
              :key="item.id"
              :label="`${item.number} ${item.label}`"
              variant="secondary"
              marginBottom="6"
              fullWidth
              @tap="open(item.id)"
            />
          </StackLayout>
        </ScrollView>
      </SNativeProvider>
    </Page>
  </Frame>
</template>
