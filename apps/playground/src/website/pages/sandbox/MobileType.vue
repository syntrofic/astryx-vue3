<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector, SelectorOption, type SelectorOptionData} from '@syntrofic/core/Selector';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Switch} from '@syntrofic/core/Switch';
import {Heading, Text} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';
import MobileTypeProduct from './MobileTypeProduct.vue';
import MobileTypeSpecimen from './MobileTypeSpecimen.vue';
import {
  DEFAULT_BASE, DEFAULT_MODE, DEFAULT_PIN_STEP, DEFAULT_RATIO, PIN_ANCHORS, RATIO_OPTIONS, ROLES,
  computeDesktopSizes, computeLiftedSizes, computePinnedSizes, mobileFormula, readableName, recommendedPinStep, semanticVars,
  type Mode,
} from './mobileTypeScale';

const ratio = ref(DEFAULT_RATIO);
const mode = ref<Mode>(DEFAULT_MODE);
const adapt = ref(true);
const pinStep = ref(DEFAULT_PIN_STEP);
const overrides = ref<Record<string, number>>({});
const ratioNumber = computed(() => Number(ratio.value));
const formula = computed(() => mobileFormula(DEFAULT_BASE, ratioNumber.value, mode.value, adapt.value, pinStep.value));
const recommended = computed(() => recommendedPinStep(ratioNumber.value));
const recommendedLabel = computed(() => PIN_ANCHORS.find(item => Number(item.value) === recommended.value)?.label);
const desktop = computed(() => computeDesktopSizes(DEFAULT_BASE, ratioNumber.value));
const pinned = computed(() => computePinnedSizes(DEFAULT_BASE, ratioNumber.value, pinStep.value));
const lifted = computed(() => computeLiftedSizes(DEFAULT_BASE, ratioNumber.value));
const mobile = computed(() => {
  if (!adapt.value) return desktop.value;
  if (mode.value === 'lift') return lifted.value;
  if (mode.value === 'pin') return pinned.value;
  return {...pinned.value, ...overrides.value};
});
const desktopStyle = computed(() => semanticVars(desktop.value));
const mobileStyle = computed(() => semanticVars(mobile.value));

function changeMode(value: string): void {
  if (value === 'lift' || value === 'pin' || value === 'custom') mode.value = value;
}
function setOverride(role: string, value: number | null): void {
  if (value == null) return;
  overrides.value = {...overrides.value, [role]: value};
}
function renderAnchor(option: SelectorOptionData) {
  return h(SelectorOption, {label: option.label ?? option.value}, Number(option.value) === recommended.value ? {
    'end-content': () => h(Badge, {variant: 'blue', label: 'Recommended'}),
  } : undefined);
}
</script>

<template>
  <div class="mobile-type">
    <aside class="mobile-type__controls" aria-label="Type scale controls">
      <VStack :gap="5">
        <VStack :gap="1">
          <Heading :level="3">Mobile Type</Heading>
          <Text type="supporting" color="secondary">How the type scale adapts on touch devices.</Text>
        </VStack>
        <Divider />
        <VStack :gap="1">
          <HStack :gap="1" v-align="center">
            <Text type="label" color="secondary">Desktop scale</Text>
            <Tooltip content="The fixed source scale you’re adapting from. Every role = round(base × ratio^step). Desktop never changes — only mobile adapts.">
              <Icon icon="info" size="sm" color="secondary" />
            </Tooltip>
          </HStack>
          <Selector label="Type Scale ratio" is-label-hidden size="sm" placeholder="Select ratio"
            :control-xstyle="{width: '100%'}" :options="RATIO_OPTIONS" :value="ratio"
            @update:value="value => { if (value !== null) ratio = value; }" />
        </VStack>
        <Divider />
        <VStack :gap="3">
          <Switch label="Mobile adaptation" description="Adjust the scale on touch devices. Off = mobile matches desktop exactly."
            :value="adapt" :on-change="value => { adapt = value; }" label-position="start" label-spacing="spread" />
          <SegmentedControl v-if="adapt" label="Adaptation strategy" size="sm" layout="fill" :value="mode" :on-change="changeMode">
            <SegmentedControlItem value="lift" label="Lift" />
            <SegmentedControlItem value="pin" label="Pin" />
            <SegmentedControlItem value="custom" label="Custom" />
          </SegmentedControl>
        </VStack>
        <Text v-if="adapt && mode === 'lift'" type="supporting" color="secondary">
          Body floors to 16px and the whole ladder lifts with it, keeping the full desktop ratio.
          Nothing is pinned — the display tier stays large and dramatic.
        </Text>
        <VStack v-if="adapt && mode === 'pin'" :gap="1">
          <HStack :gap="1" v-align="center">
            <Text type="label" color="secondary">Pin anchor</Text>
            <Tooltip content="When body is floored to 16px, the whole ladder shifts. The pinned role is re-derived back to its desktop size, so it keeps its character; everything else follows the scale.">
              <Icon icon="info" size="sm" color="secondary" />
            </Tooltip>
          </HStack>
          <Selector label="Pin anchor" is-label-hidden size="sm" :control-xstyle="{width: '100%'}"
            :options="PIN_ANCHORS" :value="String(pinStep)" :render-option="renderAnchor"
            @update:value="value => { if (value !== null) pinStep = Number(value); }" />
          <HStack v-if="pinStep !== recommended" :gap="1" v-align="center">
            <Text type="supporting" color="secondary">Recommended for this scale: {{ recommendedLabel }}</Text>
            <Button variant="ghost" size="sm" label="Use" :on-click="() => { pinStep = recommended; }" />
          </HStack>
        </VStack>
        <VStack v-if="adapt && mode === 'custom'" :gap="2">
          <HStack justify="between" v-align="center">
            <Text type="label" color="secondary">Mobile sizes</Text>
            <Button size="sm" variant="secondary" label="Reset" :on-click="() => { overrides = {}; }" />
          </HStack>
          <HStack v-for="role in ROLES" :key="role.name" :gap="3" v-align="center" justify="between">
            <StackItem size="fill" class="mobile-type__role"><Text :max-lines="1">{{ readableName(role.name) }}</Text></StackItem>
            <NumberInput :label="readableName(role.name)" is-label-hidden size="sm" units="px"
              :min="8" :max="200" :step="1" :value="mobile[role.name]"
              :on-change="value => setOverride(role.name, value)" />
          </HStack>
        </VStack>
        <template v-if="adapt">
          <Divider />
          <HStack :gap="1" v-align="start">
            <Icon icon="info" size="sm" color="secondary" />
            <Text type="supporting" color="secondary">
              Astryx inputs already jump to 16px under <code>@media (pointer: coarse)</code>
              to block mobile zoom-on-focus. Flooring body to match keeps text and inputs on one scale.
            </Text>
          </HStack>
        </template>
      </VStack>
    </aside>
    <section class="mobile-type__preview" aria-label="Desktop and mobile type previews">
      <VStack :gap="5" class="mobile-type__preview-inner">
        <div class="mobile-type__scales">
          <MobileTypeSpecimen label="Desktop" :sizes="desktop" />
          <MobileTypeSpecimen label="Mobile" :sizes="mobile" :baseline="desktop" :formula="formula" />
        </div>
        <VStack :gap="2">
          <Text type="label" color="secondary">Real components</Text>
          <div class="mobile-type__real">
            <VStack :gap="2">
              <Text type="label" weight="semibold">Desktop</Text>
              <div :style="desktopStyle"><MobileTypeProduct /></div>
            </VStack>
            <VStack :gap="2" h-align="center">
              <Text type="label" weight="semibold">Mobile</Text>
              <div class="mobile-type__phone">
                <div class="mobile-type__notch" aria-hidden="true" />
                <div class="mobile-type__screen" :style="mobileStyle"><MobileTypeProduct /></div>
              </div>
            </VStack>
          </div>
        </VStack>
      </VStack>
    </section>
  </div>
</template>

<style scoped>
.mobile-type { display: grid; grid-template-columns: 340px minmax(0, 1fr); min-block-size: 80dvh; }
.mobile-type__controls { padding: var(--spacing-4); border-inline-end: 1px solid var(--color-border); }
.mobile-type__role { min-inline-size: 0; }
.mobile-type__preview { padding: var(--spacing-6); background: var(--color-background-muted); }
.mobile-type__preview-inner { max-inline-size: 1100px; margin-inline: auto; }
.mobile-type__scales, .mobile-type__real { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-4); align-items: start; }
.mobile-type__real { grid-template-columns: minmax(0, 1fr) auto; gap: var(--spacing-6); }
.mobile-type__phone {
  position: relative; box-sizing: border-box; inline-size: min(390px, 100%); block-size: 844px;
  border: 10px solid #111; border-radius: 44px; overflow: hidden; background: var(--color-background-body);
}
.mobile-type__notch {
  position: absolute; inset-block-start: 0; inset-inline-start: 50%; transform: translateX(-50%);
  inline-size: 150px; block-size: 24px; border-radius: 0 0 14px 14px; z-index: 2; background: #111;
}
.mobile-type__screen { block-size: 100%; overflow-y: auto; padding: var(--spacing-7) var(--spacing-4) var(--spacing-4); background: var(--color-background-body); }
@media (max-width: 1180px) {
  .mobile-type__real { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 950px) {
  .mobile-type { grid-template-columns: minmax(0, 1fr); }
  .mobile-type__controls { border-inline-end: 0; border-block-end: 1px solid var(--color-border); }
}
@media (max-width: 680px) {
  .mobile-type__scales { grid-template-columns: minmax(0, 1fr); }
  .mobile-type__preview { padding: var(--spacing-3); }
}
</style>
