<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {NavHeadingMenuItem} from '@syntrofic/core/NavMenu';
import {TopNav, TopNavHeading} from '@syntrofic/core/TopNav';
import ShellLabTopItems from './ShellLabTopItems.vue';
import {LogoIcon} from './shellLabIcons';
import {encodeConfig, type ShellConfig} from './shellLabConfig';

const props = defineProps<{config: ShellConfig; onToggle: () => void}>();
const menu = computed(() => ['menu', 'full'].includes(props.config.topNavHeadingStyle));
const selfHref = computed(() => {
  const query = encodeConfig(props.config).toString();
  return query ? `#/sandbox/pages/shell-lab?${query}` : '#/sandbox/pages/shell-lab';
});
const href = computed(() => ['link', 'full'].includes(props.config.topNavHeadingStyle) ? selfHref.value : undefined);
const hasHeading = computed(() => props.config.topNavHeadingStyle !== 'none');
</script>

<template>
  <TopNav :key="`${config.showTopNavHeading}:${config.topNavAlignment}`" label="Shell Lab Navigation">
    <template v-if="config.showTopNavHeading" #heading>
      <TopNavHeading :key="`${menu}:${config.topNavHeadingIconStyle}`" :heading="hasHeading ? 'Shell Lab' : undefined" :heading-href="href"
        :superheading="hasHeading && config.showTopNavSuperheading ? 'Acme Suite' : undefined"
        :superheading-href="hasHeading && config.showTopNavSuperheading ? selfHref : undefined"
        :subheading="hasHeading && config.showTopNavSubheading ? 'Business Account' : undefined">
        <template v-if="config.topNavHeadingIconStyle !== 'none'" #logo>
          <NavIcon v-if="config.topNavHeadingIconStyle === 'navicon'"><Icon :icon="LogoIcon" size="sm" /></NavIcon>
          <Icon v-else :icon="LogoIcon" size="md" />
        </template>
        <template v-if="menu" #menu>
          <NavHeadingMenuItem v-for="index in 3" :key="index" :label="`Sibling Product ${index}`" :on-click="() => {}" />
        </template>
      </TopNavHeading>
    </template>
    <template v-if="config.topNavAlignment === 'start'" #startContent><ShellLabTopItems :mode="config.topNavStyle" :self-href="selfHref" /></template>
    <template v-if="config.topNavAlignment === 'center'" #centerContent><ShellLabTopItems :mode="config.topNavStyle" :self-href="selfHref" /></template>
    <template v-if="config.topNavAlignment === 'end' || (config.isCollapsible && config.collapseToggleLocation === 'topnav')" #endContent>
      <ShellLabTopItems v-if="config.topNavAlignment === 'end'" :mode="config.topNavStyle" :self-href="selfHref" />
      <Button v-if="config.isCollapsible && config.collapseToggleLocation === 'topnav'" label="Toggle sidebar"
        variant="ghost" is-icon-only :on-click="onToggle"><template #icon><Icon icon="menu" /></template></Button>
    </template>
  </TopNav>
</template>
