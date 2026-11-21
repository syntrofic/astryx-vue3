<script setup lang="ts">
import { $navigateTo } from 'nativescript-vue'
import { SNativeButton, SNativeProvider, SNativeText } from '@syntrofic/ui-native'
import ReviewScene from './ReviewScene.vue'
import NativeTemplateReview from './NativeTemplateReview.vue'
import NativeToolsReview from './NativeToolsReview.vue'
import NativeThemeReview from './NativeThemeReview.vue'
import NativeProductivityReview from './NativeProductivityReview.vue'
import { reviews, type ReviewID } from './review-items'

function openTemplate(kind: 'wallet' | 'fitness', label: string) {
  void $navigateTo(NativeTemplateReview, { props: { kind, label } })
}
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
            <SNativeButton label="386 移动工作台" variant="secondary" fullWidth marginBottom="6" @tap="$navigateTo(NativeProductivityReview)" />
            <SNativeButton
              v-for="item in reviews"
              :key="item.id"
              :label="`${item.number} ${item.label}`"
              variant="secondary"
              marginBottom="6"
              fullWidth
              @tap="open(item.id)"
            />
            <SNativeButton label="344 原生配置" variant="secondary" fullWidth marginBottom="6" @tap="$navigateTo(NativeToolsReview)" />
            <SNativeButton label="348 原生主题预览" variant="secondary" fullWidth marginBottom="6" @tap="$navigateTo(NativeThemeReview)" />
            <SNativeButton label="365 模拟钱包" variant="secondary" fullWidth marginBottom="6" @tap="openTemplate('wallet', '365 模拟钱包')" />
            <SNativeButton label="366 健身工作台" variant="secondary" fullWidth @tap="openTemplate('fitness', '366 健身工作台')" />
          </StackLayout>
        </ScrollView>
      </SNativeProvider>
    </Page>
  </Frame>
</template>
