// Copyright (c) Meta Platforms, Inc. and affiliates.
// Tour jsdom 行为回归：对照固定版 packages/lab/src/Tour/Tour.test.tsx。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import Tour from './Tour.vue';
import TourStep from './TourStep.vue';
import type {TourDismissSource} from './Tour.types';

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle() {
  await nextTick();
  await nextTick();
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  await nextTick();
}

async function clickText(text: string) {
  const node = Array.from(document.querySelectorAll<HTMLElement>('button'))
    .find(button => button.textContent?.trim() === text);
  if (!node) throw new Error(`button not found: ${text}`);
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  await settle();
}

function textPresent(text: string): boolean {
  return document.body.textContent?.includes(text) === true;
}

function mountTwoStep(options: {
  hasBackdrop?: boolean;
  isStepCountShown?: boolean;
  onDismiss?: (source: TourDismissSource) => void;
  initiallyActive?: boolean;
} = {}) {
  const dismissed: TourDismissSource[] = [];
  const Host = defineComponent({
    setup() {
      const active = ref(options.initiallyActive ?? true);
      const targetA = ref<HTMLElement | null>(null);
      const targetB = ref<HTMLElement | null>(null);
      const dismiss = (source: TourDismissSource) => {
        dismissed.push(source);
        options.onDismiss?.(source);
        active.value = false;
      };
      return () => [
        h('button', {type: 'button', ref: targetA}, 'Target A'),
        h('button', {type: 'button', ref: targetB}, 'Target B'),
        h(Tour as Component, {
          isActive: active.value,
          hasBackdrop: options.hasBackdrop,
          isStepCountShown: options.isStepCountShown,
          onDismiss: dismiss,
        }, {
          default: () => [
            h(TourStep as Component, {targetRef: targetA, heading: 'First'}, {default: () => 'First body'}),
            h(TourStep as Component, {targetRef: targetB, heading: 'Second'}, {default: () => 'Second body'}),
          ],
        }),
      ];
    },
  });
  const wrapper = mount(Host, {attachTo: document.body});
  mounted.push(wrapper as VueWrapper);
  return {wrapper, dismissed};
}

describe('Tour 按钮流转（固定版回归）', () => {
  it('初始只显示第一步；Next 前进、Back 返回、首步不显示 Back', async () => {
    mountTwoStep();
    await settle();
    expect(textPresent('First')).toBe(true);
    expect(textPresent('Second')).toBe(false);
    expect(Array.from(document.querySelectorAll('button')).some(node => node.textContent?.trim() === 'Back')).toBe(false);

    await clickText('Next');
    expect(textPresent('First')).toBe(false);
    expect(textPresent('Second')).toBe(true);

    await clickText('Back');
    expect(textPresent('First')).toBe(true);
    expect(textPresent('Second')).toBe(false);
  });

  it('末步按钮为 Done，推进越过末步以 complete 关闭', async () => {
    const {dismissed} = mountTwoStep();
    await settle();
    expect(textPresent('Next')).toBe(true);
    await clickText('Next');
    expect(textPresent('Done')).toBe(true);
    await clickText('Done');
    expect(dismissed).toEqual(['complete']);
    expect(textPresent('First')).toBe(false);
    expect(textPresent('Second')).toBe(false);
  });

  it('isStepCountShown 显示并随步骤更新计数', async () => {
    mountTwoStep({isStepCountShown: true});
    await settle();
    expect(textPresent('1 of 2')).toBe(true);
    await clickText('Next');
    expect(textPresent('2 of 2')).toBe(true);
  });

  it('关闭按钮以 close 报告，backdrop 点击以 backdrop 报告', async () => {
    const closeRun = mountTwoStep();
    await settle();
    const close = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(node => node.getAttribute('aria-label') === 'Close tour');
    expect(close).toBeTruthy();
    close!.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
    await settle();
    expect(closeRun.dismissed).toEqual(['close']);
    closeRun.wrapper.unmount();

    const backdropRun = mountTwoStep({hasBackdrop: true});
    await settle();
    const backdrop = document.querySelector<HTMLElement>('[data-testid="tour-backdrop"]');
    expect(backdrop).not.toBeNull();
    backdrop!.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
    await settle();
    expect(backdropRun.dismissed).toEqual(['backdrop']);
  });

  it('active step 的 highlight 存在；无 hasBackdrop 时不出现 backdrop；目标不被改类', async () => {
    mountTwoStep();
    await settle();
    expect(document.querySelector('[data-testid="tour-highlight"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="tour-backdrop"]')).toBeNull();
    const targetA = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(node => node.textContent?.trim() === 'Target A');
    expect(targetA?.className).toBe('');
  });

  it('isActive=false 时不渲染步骤', async () => {
    mountTwoStep({initiallyActive: false});
    await settle();
    expect(textPresent('First body')).toBe(false);
    expect(textPresent('Second body')).toBe(false);
  });
});
