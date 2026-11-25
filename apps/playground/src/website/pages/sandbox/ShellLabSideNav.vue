<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {NavHeadingMenuItem} from '@syntrofic/core/NavMenu';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {DashboardIcon, DocsIcon, HelpIcon, LogoIcon, MessagesIcon, ProjectsIcon, SettingsIcon} from './shellLabIcons';
import {encodeConfig, type ShellConfig} from './shellLabConfig';

const props = defineProps<{config: ShellConfig; collapsed: boolean; onCollapsedChange: (value: boolean) => void}>();
const menu = computed(() => ['menu', 'full'].includes(props.config.sideNavHeadingStyle));
const selfHref = computed(() => {
  const query = encodeConfig(props.config).toString();
  return query ? `#/sandbox/pages/shell-lab?${query}` : '#/sandbox/pages/shell-lab';
});
const href = computed(() => ['link', 'full'].includes(props.config.sideNavHeadingStyle) ? selfHref.value : undefined);
const collapsible = computed(() => !props.config.isCollapsible ? false : props.config.collapseToggleLocation === 'sidenav'
  ? true : {isCollapsed: props.collapsed, onCollapsedChange: props.onCollapsedChange, hasButton: false});
</script>

<template>
  <SideNav :key="`${config.sideNavHeadingStyle !== 'none'}:${config.showTopContent}:${config.showFooter}:${config.showFooterIcons}`"
    :collapsible="collapsible" :resizable="config.isResizable">
    <template v-if="config.sideNavHeadingStyle !== 'none'" #header>
      <SideNavHeading :key="`${menu}:${config.headingIconStyle}:${config.showHeaderEndContent}`" heading="Shell Lab" :heading-href="href"
        :superheading="config.showSuperheading ? 'Acme Suite' : undefined"
        :superheading-href="config.showSuperheading ? selfHref : undefined"
        :subheading="config.showSubheading ? 'Business Account' : undefined">
        <template v-if="config.headingIconStyle !== 'none'" #icon>
          <NavIcon v-if="config.headingIconStyle === 'navicon'"><Icon :icon="LogoIcon" size="sm" /></NavIcon>
          <Icon v-else :icon="LogoIcon" size="md" />
        </template>
        <template v-if="menu" #menu>
          <NavHeadingMenuItem v-for="index in 3" :key="index" :label="`Sibling Product ${index}`" :on-click="() => {}" />
        </template>
        <template v-if="config.showHeaderEndContent" #headerEndContent><Badge label="Pro" variant="info" /></template>
      </SideNavHeading>
    </template>
    <template v-if="config.showTopContent" #topContent><SideNavItem label="Create New" /></template>
    <template v-if="config.showFooter" #footer>
      <SideNavSection title="Account"><SideNavItem label="Jane Smith" /><SideNavItem label="Upgrade to Pro" /></SideNavSection>
    </template>
    <template v-if="config.showFooterIcons" #footerIcons>
      <Button label="Help" variant="ghost" is-icon-only><template #icon><Icon :icon="HelpIcon" /></template></Button>
      <Button label="Settings" variant="ghost" is-icon-only><template #icon><Icon :icon="SettingsIcon" /></template></Button>
    </template>
    <SideNavSection title="Navigation">
      <SideNavItem label="Dashboard" is-selected :on-click="() => {}"><template #icon><Icon :icon="DashboardIcon" /></template></SideNavItem>
      <SideNavItem label="Projects" :on-click="() => {}">
        <template #icon><Icon :icon="ProjectsIcon" /></template>
        <template #endContent><Badge :label="3" /></template>
      </SideNavItem>
      <SideNavItem label="Messages" :on-click="() => {}"><template #icon><Icon :icon="MessagesIcon" /></template></SideNavItem>
      <SideNavItem v-if="config.showNestedItems" label="Settings" collapsible>
        <template #icon><Icon :icon="SettingsIcon" /></template>
        <SideNavItem v-for="label in ['General', 'Security', 'Notifications']" :key="label" :label="label" :on-click="() => {}" />
      </SideNavItem>
    </SideNavSection>
    <SideNavSection title="Resources">
      <SideNavItem label="Documentation" :on-click="() => {}"><template #icon><Icon :icon="DocsIcon" /></template></SideNavItem>
      <SideNavItem label="API Reference" :on-click="() => {}" />
      <SideNavItem label="Support" :on-click="() => {}" />
    </SideNavSection>
  </SideNav>
</template>
