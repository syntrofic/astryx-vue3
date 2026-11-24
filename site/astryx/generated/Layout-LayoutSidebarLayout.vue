<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SLayoutPanel, SList, SListItem, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard width="100%" style="max-width: 500px">
    <SLayout>
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SHeading :level="4">Settings</SHeading>
        </SLayoutHeader>
      </template>
      <template #start>
        <SLayoutPanel :has-divider="true" role="navigation" :width="150">
          <SList>
            <SListItem label="General" :selected="true" />
            <SListItem label="Account" />
            <SListItem label="Privacy" />
            <SListItem label="Notifications" />
            <SListItem label="Security" />
          </SList>
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
            <SHeading :level="5">General Settings</SHeading>
            <SText type="body">Configure your general preferences here. The sidebar navigation allows you to switch between different settings sections.</SText>
          </SStack>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="Reset" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: the settings would reset here&quot;})">Reset</SButton>
            <SButton label="Save Changes" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})">Save Changes</SButton>
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCard>
</template>
