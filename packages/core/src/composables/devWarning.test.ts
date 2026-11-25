// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：devWarning 工具 + useDevWarning / useDevWarningPerMessage

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {
  __resetDevWarnings,
  createDevWarnings,
  devError,
  devPropError,
  devWarn,
  formatDevMessage,
  warnOnce,
} from './devWarning';
import {useDevWarning, useDevWarningPerMessage} from './useDevWarning';

let warnSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  __resetDevWarnings();
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  warnSpy.mockRestore();
  errorSpy.mockRestore();
});

describe('devWarning 工具', () => {
  it('devWarn / devError 使用 `Component: message` 格式', () => {
    expect(formatDevMessage('Button', 'oops')).toBe('Button: oops');
    devWarn('Button', 'oops');
    expect(warnSpy).toHaveBeenCalledWith('Button: oops');
    devError('Table', 'threw', 42);
    expect(errorSpy).toHaveBeenCalledWith('Table: threw', 42);
  });

  it('createDevWarnings 按 key 只警告一次（默认 key=message）', () => {
    const warn = createDevWarnings();
    warn('Field', 'same');
    warn('Field', 'same');
    warn('Field', 'other');
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });

  it('warnOnce 跨调用去重，测试重置后可再警告', () => {
    warnOnce('theme:foo', 'Theme', 'uses runtime injection');
    warnOnce('theme:foo', 'Theme', 'uses runtime injection');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    __resetDevWarnings();
    warnOnce('theme:foo', 'Theme', 'uses runtime injection');
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });

  it('devPropError 的消息包含组件与 prop', () => {
    const error = devPropError('Selector', 'options', 'must be an array.');
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Selector: `options` must be an array.');
  });
});

describe('useDevWarning', () => {
  it('挂载后条件为 true 警告一次，条件变化不重复', async () => {
    const condition = shallowRef(true);
    const Comp = defineComponent({
      setup() {
        useDevWarning('Field', 'isOptional wins', () => condition.value);
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    expect(warnSpy).toHaveBeenCalledWith('Field: isOptional wins');
    expect(warnSpy).toHaveBeenCalledTimes(1);

    condition.value = false;
    await nextTick();
    condition.value = true;
    await nextTick();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('条件为 false 时不警告', () => {
    const Comp = defineComponent({
      setup() {
        useDevWarning('Field', 'never', false);
        return () => h('div');
      },
    });
    mount(Comp);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('useDevWarningPerMessage 对每个不同消息各警告一次', async () => {
    const message = shallowRef('first problem');
    const Comp = defineComponent({
      setup() {
        useDevWarningPerMessage('Input', () => message.value);
        return () => h('div');
      },
    });
    const wrapper = mount(Comp);
    expect(warnSpy).toHaveBeenCalledWith('Input: first problem');
    message.value = 'second problem';
    await nextTick();
    expect(warnSpy).toHaveBeenCalledWith('Input: second problem');
    message.value = 'first problem';
    await nextTick();
    expect(warnSpy).toHaveBeenCalledTimes(2);
    wrapper.unmount();
  });

  it('组件外调用立即判定一次', () => {
    useDevWarning('Standalone', 'outside component');
    expect(warnSpy).toHaveBeenCalledWith('Standalone: outside component');
  });
});
