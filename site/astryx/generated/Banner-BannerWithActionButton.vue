<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBanner, SButton, SStack, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SBanner tone="info" title="Your trial expires in 3 days" description="Upgrade now to keep access to all features.">
      <template #actions>
        <SButton label="Upgrade" variant="secondary" size="sm" href="#" />
      </template>
    </SBanner>
    <SBanner tone="warning" title="API key expires soon" description="Generate a new key before December 1 to avoid service interruption.">
      <template #actions>
        <SButton label="Renew key" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: a new API key would be generated here&quot;})" />
      </template>
    </SBanner>
    <SBanner tone="danger" title="Payment failed" description="We could not process your last payment.">
      <template #actions>
        <SButton label="Retry" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: the payment would be retried here&quot;})" />
      </template>
    </SBanner>
  </SStack>
</template>
