// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useInteractiveRole / InteractiveRoleContext

import {describe, expect, it} from 'vitest';
import {computed, defineComponent, h, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {
  provideInteractiveRoleContext,
  useInteractiveRole,
  useInteractiveRoleContext,
  type InteractiveRole,
} from './useInteractiveRole';

function mountRole(props: {
  href?: string;
  hasOnClick?: boolean;
  isDisabled?: boolean;
}): {role: () => InteractiveRole; wrapper: ReturnType<typeof mount>} {
  const href = shallowRef(props.href);
  const onClick = props.hasOnClick
    ? shallowRef<((...args: never[]) => unknown) | null>(() => {})
    : shallowRef<((...args: never[]) => unknown) | null>(null);
  const isDisabled = shallowRef(props.isDisabled ?? false);
  let role: InteractiveRole = 'inert';
  const Comp = defineComponent({
    setup() {
      const resolved = useInteractiveRole({href, onClick, isDisabled});
      return () => {
        role = resolved.value;
        return h('span', resolved.value);
      };
    },
  });
  const wrapper = mount(Comp);
  return {
    role: () => role,
    wrapper,
  };
}

describe('useInteractiveRole', () => {
  it('href 优先 → link', () => {
    const {role, wrapper} = mountRole({href: '/docs'});
    expect(role()).toBe('link');
    wrapper.unmount();
  });

  it('onClick → button（无 href）', () => {
    const {role, wrapper} = mountRole({hasOnClick: true});
    expect(role()).toBe('button');
    wrapper.unmount();
  });

  it('都没有 → inert', () => {
    const {role, wrapper} = mountRole({});
    expect(role()).toBe('inert');
    wrapper.unmount();
  });

  it('disabled 时忽略 href（禁用 link 是无障碍反模式）', () => {
    const inert = mountRole({href: '/docs', isDisabled: true});
    expect(inert.role()).toBe('inert');
    inert.wrapper.unmount();

    const button = mountRole({href: '/docs', hasOnClick: true, isDisabled: true});
    expect(button.role()).toBe('button');
    button.wrapper.unmount();
  });

  it('响应式 href / disabled 变化', async () => {
    const href = shallowRef<string | undefined>(undefined);
    const isDisabled = shallowRef(false);
    let resolved = '';
    const Comp = defineComponent({
      setup() {
        const role = useInteractiveRole({href, isDisabled});
        return () => {
          resolved = role.value;
          return h('span');
        };
      },
    });
    const wrapper = mount(Comp);
    expect(resolved).toBe('inert');
    href.value = '/x';
    await wrapper.vm.$nextTick();
    expect(resolved).toBe('link');
    isDisabled.value = true;
    await wrapper.vm.$nextTick();
    expect(resolved).toBe('inert');
    wrapper.unmount();
  });
});

describe('InteractiveRoleContext', () => {
  it('provider 的 role 覆盖无 href/onClick 的子组件', () => {
    let resolved = '';
    const Child = defineComponent({
      setup() {
        const role = useInteractiveRole({});
        return () => {
          resolved = role.value;
          return h('span');
        };
      },
    });
    const Parent = defineComponent({
      setup() {
        provideInteractiveRoleContext(computed(() => 'button' as const));
        return () => h(Child);
      },
    });
    const wrapper = mount(Parent);
    expect(resolved).toBe('button');
    wrapper.unmount();
  });

  it('无 provider 时 useInteractiveRoleContext 返回 null', () => {
    let resolved: InteractiveRole | null = 'button';
    const Comp = defineComponent({
      setup() {
        resolved = useInteractiveRoleContext();
        return () => h('span');
      },
    });
    mount(Comp);
    expect(resolved).toBeNull();
  });

  it('href 仍优先于 context 覆盖', () => {
    const href = shallowRef('/x');
    let resolved: InteractiveRole = 'inert';
    const Child = defineComponent({
      setup() {
        const role = useInteractiveRole({href});
        resolved = role.value;
        return () => h('span');
      },
    });
    const Parent = defineComponent({
      setup() {
        provideInteractiveRoleContext(computed(() => 'button' as const));
        return () => h(Child);
      },
    });
    const wrapper = mount(Parent);
    expect(resolved).toBe('link');
    wrapper.unmount();
  });
});
