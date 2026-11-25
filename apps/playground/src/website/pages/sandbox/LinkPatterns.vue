<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core/Breadcrumbs';
import {Divider} from '@syntrofic/core/Divider';
import {Link, LinkProvider} from '@syntrofic/core/Link';
import {SideNav, SideNavItem} from '@syntrofic/core/SideNav';
import {VStack} from '@syntrofic/core/Stack';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';
import {useSiteSection} from '../../router';

const tab = ref('overview');
const path = '#/sandbox/pages/polymorphic-link';

function simulatedLink(name: string, color: string) {
  return defineComponent({
    name, inheritAttrs: false,
    props: {href: String, onClick: Function},
    setup(props, {attrs, slots}) {
      return () => h('a', {
        ...attrs,
        href: props.href,
        style: [attrs.style as object, {outline: `2px dashed ${color}`, outlineOffset: '-2px'}],
        onClick: (event: MouseEvent) => {
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
            event.preventDefault();
            console.log(`[${name}] Navigate to: ${props.href}`);
          }
          props.onClick?.(event);
        },
      }, slots.default?.());
    },
  });
}
const defaultLink = simulatedLink('SimulatedNextLink', 'var(--color-border-blue)');
const overrideLink = simulatedLink('GreenLink', 'var(--color-border-success)');
const items = [['Home', '/'], ['Products', '/products'], ['About', '/about']] as const;
useSiteSection('sandbox');
</script>

<template>
  <VStack :gap="6" max-width="960px">
    <VStack :gap="2">
      <Heading :level="1">Polymorphic Link</Heading>
      <Text color="secondary">Set a custom link component with LinkProvider or override it on one component with <code>as</code>.</Text>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Provider Demo</Heading>
      <Text color="secondary">The simulated custom link has a blue dashed outline. Activate it to see a navigation log in the console.</Text>
      <LinkProvider :component="defaultLink">
        <VStack :gap="4">
          <Text type="supporting" weight="bold">TopNav</Text>
          <TopNav label="Provider demo navigation" class="link-patterns__nav">
            <template #heading><TopNavHeading heading="My App" /></template>
            <template #startContent>
              <TopNavItem v-for="[label, href] in items" :key="href" :label="label" :href="href" :is-selected="label === 'Home'" />
            </template>
          </TopNav>
          <Text type="supporting" weight="bold">Breadcrumbs</Text>
          <Breadcrumbs label="Provider breadcrumbs">
            <BreadcrumbItem href="/">Home</BreadcrumbItem>
            <BreadcrumbItem href="/products">Products</BreadcrumbItem>
            <BreadcrumbItem is-current>Widget</BreadcrumbItem>
          </Breadcrumbs>
          <Text type="supporting" weight="bold">TabList (with href)</Text>
          <TabList v-model:value="tab">
            <Tab value="overview" label="Overview" href="/overview" />
            <Tab value="details" label="Details" href="/details" />
            <Tab value="reviews" label="Reviews" href="/reviews" />
          </TabList>
          <Text type="supporting" weight="bold">SideNav</Text>
          <div class="link-patterns__side">
            <SideNav aria-label="Provider sidenav">
              <SideNavItem label="Dashboard" href="/dashboard" is-selected />
              <SideNavItem label="Settings" href="/settings" />
              <SideNavItem label="Profile" href="/profile" />
            </SideNav>
          </div>
          <Text type="supporting" weight="bold">Link</Text>
          <Link href="/docs">Go to documentation</Link>
        </VStack>
      </LinkProvider>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Per-Component Override</Heading>
      <Text color="secondary">Products uses a green link via <code>as</code>. The other items inherit the provider.</Text>
      <LinkProvider :component="defaultLink">
        <TopNav label="Override demo navigation" class="link-patterns__nav">
          <template #heading><TopNavHeading heading="Override Demo" /></template>
          <template #startContent>
            <TopNavItem v-for="[label, href] in items" :key="href" :label="label" :href="href"
              :as="label === 'Products' ? overrideLink : undefined" :is-selected="label === 'Home'" />
          </template>
        </TopNav>
      </LinkProvider>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Default Behavior</Heading>
      <Text color="secondary">The same components outside a provider render native links to sections on this page.</Text>
      <TopNav label="Default navigation" class="link-patterns__nav">
        <template #heading><TopNavHeading heading="Default" /></template>
        <template #startContent>
          <TopNavItem v-for="[label] in items" :key="label" :label="label"
            :href="`${path}#${label.toLowerCase()}`" :is-selected="label === 'Home'" />
        </template>
      </TopNav>
      <Breadcrumbs label="Default breadcrumbs">
        <BreadcrumbItem :href="`${path}#home`">Home</BreadcrumbItem>
        <BreadcrumbItem :href="`${path}#products`">Products</BreadcrumbItem>
        <BreadcrumbItem is-current>Current Page</BreadcrumbItem>
      </Breadcrumbs>
      <Text v-for="[label] in items" :id="label.toLowerCase()" :key="label" class="s-site-section" tabindex="-1">{{ label }}</Text>
    </VStack>
  </VStack>
</template>

<style scoped>
.link-patterns__nav, .link-patterns__side { border: 1px solid var(--color-border); border-radius: var(--radius-container); }
.link-patterns__side { width: min(100%, 240px); }
</style>
