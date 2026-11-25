<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {reactive, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Dialog} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {HoverCard} from '@syntrofic/core/HoverCard';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {List, ListItem} from '@syntrofic/core/List';
import {Popover} from '@syntrofic/core/Popover';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Selector} from '@syntrofic/core/Selector';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Slider} from '@syntrofic/core/Slider';
import {Spinner} from '@syntrofic/core/Spinner';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Switch} from '@syntrofic/core/Switch';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Tooltip} from '@syntrofic/core/Tooltip';

const modalOpen = ref(false);
const switches = reactive([{label: 'Notifications', value: false}, {label: 'Sync', value: true}]);
const checks = reactive([{label: 'Option A', value: false}, {label: 'Option B', value: true}, {label: 'Option C', value: false}]);
const slider = ref(50);
const email = ref('ted@example.com');
const showStatus = ref(false);
const fruit = ref<string | null>('Apple');
const progress = ref(65);
const tab = ref('overview');
const reduced = ref(false);
const moved = ref(false);
const placements = [{label: 'Below', value: 'below'}, {label: 'Above', value: 'above'},
  {label: 'End', value: 'end'}, {label: 'Start', value: 'start'}] as const;
const buttons = [{label: 'Primary', variant: 'primary'}, {label: 'Secondary', variant: 'secondary'},
  {label: 'Ghost', variant: 'ghost'}, {label: 'Destructive', variant: 'destructive'}] as const;
const menu = [
  {label: 'Edit', onClick: () => {}}, {label: 'Duplicate', onClick: () => {}},
  {type: 'divider' as const}, {label: 'Delete', onClick: () => {}},
];
const fruits = ['Apple', 'Banana', 'Orange', 'Mango'].map(value => ({value, label: value}));
const statuses = [{variant: 'success', label: 'Online'}, {variant: 'warning', label: 'Away'},
  {variant: 'error', label: 'Busy'}] as const;
const tabs = [{value: 'overview', label: 'Overview'}, {value: 'analytics', label: 'Analytics'},
  {value: 'reports', label: 'Reports'}, {value: 'settings', label: 'Settings'}];
const rows = [{label: 'Dashboard', description: 'View your metrics'},
  {label: 'Projects', description: 'Manage active projects'},
  {label: 'Settings', description: 'Configure preferences'}];
</script>

<template>
  <VStack :gap="6" class="sandbox-motion">
    <VStack :gap="2">
      <Heading :level="1">Motion Examples</Heading>
      <Text type="body" color="secondary">
        How Astryx components apply duration and easing tokens. Each example identifies the tokens driving the motion.
      </Text>
    </VStack>

    <Card>
      <VStack :gap="4">
        <Text type="label">Navigation &amp; Overlays</Text>
        <Text type="supporting" color="secondary">Modal — backdrop fade and content entry · duration-medium-max</Text>
        <HStack><Button label="Open modal" :on-click="() => { modalOpen = true; }" /></HStack>
      </VStack>
    </Card>
    <Dialog :is-open="modalOpen" :width="420" :on-open-change="value => { modalOpen = value; }" aria-label="Confirm action">
      <Layout>
        <template #header><LayoutHeader has-divider :padding="4"><Heading :level="3">Confirm action</Heading></LayoutHeader></template>
        <template #content>
          <LayoutContent :padding="4">
            <Text type="body" color="secondary">
              The dialog uses the active theme's motion tokens for entry and dismiss. Backdrop and content animate together.
            </Text>
          </LayoutContent>
        </template>
        <template #footer>
          <LayoutFooter has-divider :padding="4">
            <HStack :gap="2">
              <Button label="Cancel" variant="secondary" :on-click="() => { modalOpen = false; }" />
              <Button label="Confirm" variant="primary" :on-click="() => { modalOpen = false; }" />
            </HStack>
          </LayoutFooter>
        </template>
      </Layout>
    </Dialog>

    <Card>
      <VStack :gap="4">
        <Text type="label">Micro-Interactions</Text>
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Buttons — hover, press, focus · duration-fast · Dropdown · duration-fast-max</Text>
          <HStack :gap="2" wrap="wrap">
            <Button v-for="button in buttons" :key="button.label" v-bind="button" />
            <DropdownMenu :button="{label: 'Dropdown', variant: 'secondary'}" :items="menu" />
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Popover · HoverCard · Tooltip — fade + translate · duration-fast-max · direction-aware</Text>
          <HStack :gap="2" v-align="center" wrap="wrap">
            <Popover v-for="placement in placements" :key="placement.value" :placement="placement.value" :has-close-button="false">
              <Button :label="placement.label" variant="secondary" size="sm" />
              <template #content>
                <Card variant="transparent" :padding="3" :max-width="220">
                  <VStack :gap="1">
                    <Text type="label">Popover</Text>
                    <Text type="supporting" color="secondary">Uses duration-fast-max. Fades and translates toward the trigger.</Text>
                  </VStack>
                </Card>
              </template>
            </Popover>
            <HoverCard placement="below">
              <Button label="HoverCard" variant="secondary" size="sm" />
              <template #content>
                <Card variant="transparent" :padding="3" :max-width="220">
                  <VStack :gap="1">
                    <Text type="label">HoverCard</Text>
                    <Text type="supporting" color="secondary">Hover to trigger · duration-fast-max</Text>
                  </VStack>
                </Card>
              </template>
            </HoverCard>
            <Tooltip content="Tooltip · duration-fast-max"><Button label="Tooltip" variant="secondary" size="sm" /></Tooltip>
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Switches — thumb slide, track color · duration-fast</Text>
          <HStack :gap="4" wrap="wrap">
            <Switch v-for="item in switches" :key="item.label" :label="item.label" :value="item.value"
              :on-change="value => { item.value = value; }" />
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Checkboxes — check transition · duration-fast</Text>
          <HStack :gap="6" wrap="wrap">
            <CheckboxInput v-for="item in checks" :key="item.label" :label="item.label" :value="item.value"
              :on-change="value => { item.value = value; }" />
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Slider — thumb travel · duration-fast · value tooltip · duration-fast-min</Text>
          <div class="sandbox-motion__wide">
            <Slider label="Volume" :value="slider" :min="0" :max="100"
              @update:value="value => { if (typeof value === 'number') slider = value; }" />
          </div>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Input validation — status message entry · duration-fast-max</Text>
          <HStack :gap="3" v-align="end" wrap="wrap">
            <StackItem size="fill" class="sandbox-motion__wide">
              <TextInput v-model:value="email" label="Email" placeholder="Enter email..."
                :status="showStatus ? {type: 'success', message: 'Email verified'} : undefined" />
            </StackItem>
            <Button :label="showStatus ? 'Clear' : 'Validate'" :variant="showStatus ? 'ghost' : 'secondary'"
              :on-click="() => { showStatus = !showStatus; }" />
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Selector — open/close, chevron rotation · duration-fast-max</Text>
          <div class="sandbox-motion__narrow">
            <Selector v-model:value="fruit" label="Fruit" :options="fruits" />
          </div>
        </VStack>
      </VStack>
    </Card>

    <Card>
      <VStack :gap="4">
        <Text type="label">Loading &amp; Status</Text>
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Spinners — continuous rotation · duration-medium-max</Text>
          <HStack :gap="4" v-align="center"><Spinner size="sm" /><Spinner size="md" /><Spinner size="lg" /></HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Skeletons — pulsing opacity with stagger · duration-medium-max</Text>
          <HStack :gap="3" v-align="center">
            <Skeleton :width="40" :height="40" radius="rounded" :index="0" />
            <StackItem size="fill"><VStack :gap="1"><Skeleton :width="160" :height="14" :index="1" />
              <Skeleton :width="100" :height="10" :index="2" /></VStack></StackItem>
          </HStack>
          <Skeleton width="100%" :height="12" :index="3" />
          <Skeleton width="80%" :height="12" :index="4" />
          <Skeleton width="60%" :height="12" :index="5" />
        </VStack>
        <Divider />
        <VStack :gap="3">
          <Text type="supporting" color="secondary">Progress — determinate: duration-medium · indeterminate: continuous</Text>
          <ProgressBar :value="progress" :label="`${progress}%`" />
          <HStack :gap="2" wrap="wrap">
            <Button v-for="value in [0, 25, 50, 75, 100]" :key="value" :label="`${value}%`" variant="ghost" size="sm"
              :on-click="() => { progress = value; }" />
          </HStack>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Status dots — continuous pulse · 2s loop</Text>
          <HStack :gap="4" v-align="center" wrap="wrap">
            <HStack v-for="status in statuses" :key="status.label" :gap="2" v-align="center">
              <StatusDot v-bind="status" is-pulsing /><Text type="body">{{ status.label }}</Text>
            </HStack>
          </HStack>
        </VStack>
      </VStack>
    </Card>

    <Card>
      <VStack :gap="4">
        <Text type="label">Surface Interactions</Text>
        <VStack :gap="2">
          <Text type="supporting" color="secondary">Tabs — color, active indicator · duration-fast</Text>
          <TabList v-model:value="tab"><Tab v-for="item in tabs" :key="item.value" v-bind="item" /></TabList>
        </VStack>
        <Divider />
        <VStack :gap="2">
          <Text type="supporting" color="secondary">List items — background hover · duration-fast-min</Text>
          <List density="balanced" has-dividers>
            <ListItem v-for="row in rows" :key="row.label" v-bind="row" :on-click="() => {}" />
          </List>
        </VStack>
      </VStack>
    </Card>

    <Card>
      <VStack :gap="4">
        <Text type="label">Reduced Motion</Text>
        <Text type="supporting" color="secondary">
          Honor the OS-level prefers-reduced-motion setting and replace movement with instant state changes. Toggle the switch to simulate.
        </Text>
        <div class="sandbox-motion__lane">
          <div class="sandbox-motion__ball" :class="{'is-moved': moved, 'is-reduced': reduced}" />
        </div>
        <HStack :gap="3" v-align="center" wrap="wrap">
          <Button :label="moved ? 'Reset' : 'Move'" variant="primary" size="sm" :on-click="() => { moved = !moved; }" />
          <Switch label="Simulate reduced motion" :value="reduced" :on-change="value => { reduced = value; }" />
        </HStack>
      </VStack>
    </Card>
  </VStack>
</template>

<style scoped>
.sandbox-motion { max-inline-size: 960px; padding: var(--spacing-6); }
.sandbox-motion__wide { max-inline-size: 300px; }
.sandbox-motion__narrow { max-inline-size: 220px; }
.sandbox-motion__lane { position: relative; height: 48px; padding-block: var(--spacing-2); container-type: inline-size; }
.sandbox-motion__ball { width: 32px; height: 32px; border-radius: var(--radius-full); background: var(--color-accent); transition: transform var(--duration-medium) var(--ease-standard); transform: translateX(0); }
.sandbox-motion__ball.is-moved { transform: translateX(min(280px, calc(100cqi - 32px))); }
.sandbox-motion__ball.is-reduced { transition-duration: 0ms; }
@media (prefers-reduced-motion: reduce) {
  .sandbox-motion__ball { transition-duration: 0ms; }
}
@media (max-width: 640px) {
  .sandbox-motion { padding-inline: 0; }
}
</style>
