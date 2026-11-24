<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBlockquote, SCard, SGrid, SGridSpan } from '../../../src'

</script>

<template>
  <SGrid :columns="2" gap="var(--sy-astryx-spacing-3)" style="max-width: 600px">
    <SCard padding="var(--sy-astryx-spacing-4)">
      <SBlockquote attribution="Sarah K., Lead Engineer">Shipping UI has never been this fast. Our team went from design to production in a single afternoon.</SBlockquote>
    </SCard>
    <SCard padding="var(--sy-astryx-spacing-4)">
      <SBlockquote attribution="Marcus T., Product Designer">The token system means every new screen just looks right — no manual color or spacing decisions.</SBlockquote>
    </SCard>
    <SGridSpan :columns="2">
      <SCard padding="var(--sy-astryx-spacing-4)">
        <SBlockquote attribution="Priya L., Engineering Manager">Onboarding a new engineer used to take a week of design review. Now they're shipping accessible, polished components on day one.</SBlockquote>
      </SCard>
    </SGridSpan>
  </SGrid>
</template>
