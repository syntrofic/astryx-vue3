<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SGrid :columns="2" gap="var(--sy-astryx-spacing-4)" :width="520" max-width="100%">
    <SCard elevation="none">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">elevation=&quot;none&quot;</SHeading>
        <SText type="supporting" color="secondary">Flat — sits on the page (default)</SText>
      </SStack>
    </SCard>
    <SCard elevation="low">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">elevation=&quot;low&quot;</SHeading>
        <SText type="supporting" color="secondary">Low — lifts off slightly</SText>
      </SStack>
    </SCard>
    <SCard elevation="med">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">elevation=&quot;med&quot;</SHeading>
        <SText type="supporting" color="secondary">Med — clearly raised</SText>
      </SStack>
    </SCard>
    <SCard elevation="high">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
        <SHeading :level="4">elevation=&quot;high&quot;</SHeading>
        <SText type="supporting" color="secondary">High — floats well above</SText>
      </SStack>
    </SCard>
  </SGrid>
</template>
