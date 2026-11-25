<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, defineComponent, h, ref, watchEffect} from 'vue';
import {
  InternationalizationProvider, SegmentedControl, SegmentedControlItem, VStack, useDirection,
} from '@syntrofic/core';

const points = [10, 25, 18, 40, 32, 60, 48, 75];
const lang = ref<'en' | 'ar'>('en');
const direction = computed(() => lang.value === 'ar' ? 'rtl' : 'ltr');

function setLocale(next: string): void {
  if (next === 'en' || next === 'ar') lang.value = next;
}

const Sparkline = defineComponent({
  name: 'Sparkline',
  setup() {
    const canvasRef = ref<HTMLCanvasElement | null>(null);
    const resolvedDirection = useDirection();

    watchEffect(() => {
      const canvas = canvasRef.value;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const {width, height} = canvas;
      const rtl = resolvedDirection.value === 'rtl';
      const step = width / (points.length - 1);
      const min = Math.min(...points);
      const range = Math.max(...points) - min || 1;
      const x = (index: number) => rtl ? width - index * step : index * step;
      const y = (value: number) => height - ((value - min) / range) * (height - 10) - 5;

      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.strokeStyle = '#0064e0';
      ctx.lineWidth = 2;
      ctx.moveTo(x(0), y(points[0]));
      for (const [index, value] of points.entries()) {
        if (index > 0) ctx.lineTo(x(index), y(value));
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x(points.length - 1), y(points[points.length - 1]), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0064e0';
      ctx.fill();
    }, {flush: 'post'});

    return () => h('canvas', {
      ref: canvasRef,
      width: 200,
      height: 60,
      'data-testid': 'sparkline-canvas',
      'data-direction': resolvedDirection.value,
      style: {border: '1px solid var(--color-border)', borderRadius: '4px'},
    });
  },
});
</script>

<template>
  <InternationalizationProvider :locale="lang" :dir="direction">
    <VStack :gap="4" h-align="center" :dir="direction" style="width: 100%">
      <SegmentedControl label="Locale" :value="lang" size="sm" @change="setLocale">
        <SegmentedControlItem value="en" label="English (LTR)" />
        <SegmentedControlItem value="ar" label="العربية (RTL)" />
      </SegmentedControl>
      <Sparkline />
    </VStack>
  </InternationalizationProvider>
</template>
