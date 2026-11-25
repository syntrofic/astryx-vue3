<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, reactive, ref, watch} from 'vue';
import {AppShell, type MobileNavConfig} from '@syntrofic/core/AppShell';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {MobileNav, MobileNavToggle} from '@syntrofic/core/MobileNav';
import {Selector} from '@syntrofic/core/Selector';
import {SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import ShellLabSideNav from './ShellLabSideNav.vue';
import ShellLabTopNav from './ShellLabTopNav.vue';
import {encodeConfig, groups, readConfig, type ShellConfig} from './shellLabConfig';
import {DashboardIcon, MessagesIcon, ProjectsIcon} from './shellLabIcons';

const props = defineProps<{query?: string}>();
const config = reactive(readConfig(props.query));
const showConfig = ref(true);
const collapsed = ref(false);
const emptySlot = defineComponent({render: () => null});
const activeRoute = '#/sandbox/pages/shell-lab';

function setConfig(key: keyof ShellConfig, value: string | boolean | null): void {
  if (value !== null) Object.assign(config, {[key]: value});
}
watch(config, () => {
  const query = encodeConfig(config).toString();
  window.history.replaceState(window.history.state, '', query ? `${activeRoute}?${query}` : activeRoute);
});

function setCollapsed(value: boolean): void {
  collapsed.value = value;
}

const quickLinks = ['Docs', 'Help Center'];
const navigationLinks = [
  {label: 'Dashboard', icon: DashboardIcon}, {label: 'Projects', icon: ProjectsIcon}, {label: 'Messages', icon: MessagesIcon},
];
const mobileNav = computed<MobileNavConfig | false>(() => {
  if (config.mobileNavMode === 'disabled') return false;
  const breakpoint = config.sideNavBreakpoint;
  if (config.mobileNavMode === 'customToggle') return {breakpoint, hasToggle: false};
  if (config.mobileNavMode !== 'customContent') return {breakpoint};
  return {
    breakpoint,
    content: h(MobileNav, {header: 'Custom Nav', side: config.mobileNavSide}, {default: () => [
      h('div', {class: 'sandbox-shell-lab__search'}, [
        h('input', {type: 'search', placeholder: 'Search navigation...', 'aria-label': 'Search navigation'}),
      ]),
      h(SideNavSection, {title: 'Quick Links'}, {default: () =>
        quickLinks.map(label => h(SideNavItem, {label, onClick: () => {}}))}),
      h(SideNavSection, {title: 'Navigation'}, {default: () =>
        navigationLinks.map(({label, icon}) => h(SideNavItem, {
          label, isSelected: label === 'Dashboard', onClick: () => {},
        }, {icon: () => h(Icon, {icon})}))}),
    ]}),
  };
});
</script>

<template>
  <div class="sandbox-shell-lab">
    <AppShell :key="`${config.topNavMode !== 'hide'}:${config.sideNavMode !== 'hide'}:${config.showBanner}`"
      :variant="config.variant" :height="config.height" :content-padding="6" :mobile-nav="mobileNav">
      <template v-if="config.showBanner" #banner>
        <Banner status="info" title="Shell Lab — System announcement banner" container="section" is-dismissable />
      </template>
      <template v-if="config.topNavMode !== 'hide'" #topNav>
        <ShellLabTopNav v-if="config.topNavMode === 'show'" :config="config" :on-toggle="() => setCollapsed(!collapsed)" />
        <component :is="emptySlot" v-else />
      </template>
      <template v-if="config.sideNavMode !== 'hide'" #sideNav>
        <ShellLabSideNav v-if="config.sideNavMode === 'show'" :config="config" :collapsed="collapsed"
          :on-collapsed-change="setCollapsed" />
        <component :is="emptySlot" v-else />
      </template>
      <VStack :gap="6">
        <VStack :gap="2">
          <HStack :gap="3" v-align="center">
            <MobileNavToggle v-if="config.mobileNavMode === 'customToggle'" label="Open navigation" />
            <Heading :level="1">Shell Lab</Heading>
          </HStack>
          <Text type="body" color="secondary">
            Use the configuration panel to experiment with different shell and navigation setups.
            Resize the browser to test responsive behavior and collapse breakpoints.
          </Text>
        </VStack>
        <Card :padding="4">
          <VStack :gap="3">
            <Heading :level="3">Active Config</Heading>
            <pre class="sandbox-shell-lab__active">{{ JSON.stringify(config, null, 2) }}</pre>
          </VStack>
        </Card>
        <Card v-for="index in 10" :key="index" :padding="4">
          <VStack :gap="2">
            <Heading :level="4">Content Block {{ index }}</Heading>
            <Text type="body" color="secondary">
              Sample content to test scroll behavior in fill vs auto height mode.
              The shell should handle overflow correctly regardless of content length.
            </Text>
          </VStack>
        </Card>
      </VStack>
    </AppShell>

    <div v-if="showConfig" id="sandbox-shell-lab-config" class="sandbox-shell-lab__panel">
      <Card>
        <VStack :gap="4">
          <Heading :level="3">Shell Configuration</Heading>
          <template v-for="(group, index) in groups" :key="group.title">
            <Divider v-if="index" />
            <VStack :gap="3">
              <Heading :level="4">{{ group.title }}</Heading>
              <template v-for="control in group.fields" :key="control.key">
                <template v-if="!control.when || control.when(config)">
                  <Selector v-if="control.options" :label="control.label" :options="[...control.options]"
                    :value="String(config[control.key])" size="sm"
                    @update:value="value => setConfig(control.key, value)" />
                  <Switch v-else :label="control.label" :value="Boolean(config[control.key])"
                    :on-change="value => setConfig(control.key, value)" />
                </template>
              </template>
            </VStack>
          </template>
        </VStack>
      </Card>
    </div>
    <div class="sandbox-shell-lab__toggle">
      <Button :label="showConfig ? '✕ Hide Config' : '⚙ Config'" aria-controls="sandbox-shell-lab-config"
        :aria-expanded="showConfig" :on-click="() => { showConfig = !showConfig; }" />
    </div>
  </div>
</template>

<style>
.sandbox-shell-lab { inline-size: 100%; }
.sandbox-shell-lab__active {
  padding: var(--spacing-3);
  margin: 0;
  overflow: auto;
  border-radius: var(--radius-element);
  background: var(--color-background-body);
  font-size: 12px;
}
.sandbox-shell-lab__panel {
  position: fixed;
  inset-block-start: 16px;
  inset-inline-end: 16px;
  z-index: 10000;
  inline-size: min(360px, calc(100vw - 32px));
  max-block-size: calc(100dvh - 72px);
  overflow: auto;
}
.sandbox-shell-lab__toggle { position: fixed; inset-block-end: 16px; inset-inline-end: 16px; z-index: 10001; }
.sandbox-shell-lab__search { padding: var(--spacing-3); }
.sandbox-shell-lab__search input {
  width: 100%;
  padding: var(--spacing-2) var(--spacing-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-element);
  background: var(--color-background-body);
}
</style>
