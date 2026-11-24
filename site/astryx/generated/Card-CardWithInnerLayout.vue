<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard :width="380" max-width="100%">
    <SLayout>
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SHeading :level="3">Edit Profile</SHeading>
        </SLayoutHeader>
      </template>
      <template #content>
        <SLayoutContent>
          <SText type="body" color="secondary">Update your display name, bio, and profile photo. Changes are saved immediately.</SText>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="Cancel" variant="ghost" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})" />
            <SButton label="Save changes" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your profile changes would be saved here&quot;})" />
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCard>
</template>
