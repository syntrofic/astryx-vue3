<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Slider} from '@syntrofic/core/Slider';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Tooltip} from '@syntrofic/core/Tooltip';
import {useMotionLab} from './motionLabStore';

const {speed, setSpeed, reducedMotion, setReducedMotion, compare, setCompare,
  isLooping, setLooping, replay, reset, dirtyTokens} = useMotionLab();
const speeds = [1, 2, 4, 8];
function changeReduction(value: string): void {
  if (value === 'off' || value === 'degrade' || value === 'delete') setReducedMotion(value);
}
function changeComparison(value: string): void {
  if (value === 'both' || value === 'before' || value === 'after') setCompare(value);
}
</script>

<template>
  <HStack :gap="3" v-align="center" wrap="wrap" class="motion-control-rail">
    <HStack :gap="1.5" v-align="center" wrap="wrap">
      <Text type="supporting" color="secondary">Speed</Text>
      <div class="motion-control-rail__slider">
        <Slider label="Slow motion multiplier" is-label-hidden :value="speed" :min="0.25" :max="8" :step="0.25" value-display="none"
          @change="value => { if (typeof value === 'number') setSpeed(value); }" />
      </div>
      <Text type="supporting" class="motion-control-rail__value">{{ speed }}×</Text>
      <HStack :gap="0.5">
        <Button v-for="preset in speeds" :key="preset" size="sm" :variant="speed === preset ? 'secondary' : 'ghost'"
          :label="`${preset}×`" :on-click="() => setSpeed(preset)" />
      </HStack>
    </HStack>
    <HStack :gap="1.5" v-align="center">
      <Text type="supporting" color="secondary">Reduced motion</Text>
      <SegmentedControl label="Reduced motion policy" :value="reducedMotion" :on-change="changeReduction" size="sm">
        <SegmentedControlItem value="off" label="Off" />
        <SegmentedControlItem value="degrade" label="Degrade" />
        <SegmentedControlItem value="delete" label="Delete" />
      </SegmentedControl>
    </HStack>
    <HStack :gap="1.5" v-align="center">
      <Text type="supporting" color="secondary">Show</Text>
      <SegmentedControl label="Which side of each comparison to show" :value="compare" :on-change="changeComparison" size="sm">
        <SegmentedControlItem value="both" label="Both" />
        <SegmentedControlItem value="before" label="Today" />
        <SegmentedControlItem value="after" label="Proposed" />
      </SegmentedControl>
    </HStack>
    <span class="motion-control-rail__spacer" />
    <HStack :gap="1" v-align="center">
      <Tooltip v-if="dirtyTokens.length" :content="`${dirtyTokens.length} token(s) changed from the proposal`">
        <Text type="supporting" color="secondary">{{ dirtyTokens.length }} tuned</Text>
      </Tooltip>
      <Button size="sm" :variant="isLooping ? 'secondary' : 'ghost'" :label="isLooping ? 'Looping' : 'Loop off'"
        :on-click="() => setLooping(!isLooping)" />
      <Button size="sm" variant="ghost" label="Replay" :on-click="replay" />
      <Button size="sm" variant="ghost" label="Reset" :on-click="reset" />
    </HStack>
  </HStack>
</template>

<style scoped>
.motion-control-rail { position: sticky; inset-block-start: var(--astryx-header-offset, 0px); z-index: 40;
  inline-size: 100%; padding: 8px 16px; border-block-end: 1px solid var(--color-border); background: var(--color-background-surface); }
.motion-control-rail__slider { inline-size: 132px; }
.motion-control-rail__spacer { flex-grow: 1; }
.motion-control-rail__value { font-family: var(--font-family-code); min-inline-size: 34px; }
</style>
