// Copyright (c) Meta Platforms, Inc. and affiliates.
// Multi-root components (element + sibling tooltip) must keep the caller's
// `<style scoped>` attribute on their primary element, like single-root ones.

import {describe, expect, it} from 'vitest';
import {defineComponent, h, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import Text from '../components/Text/Text.vue';
import Heading from '../components/Heading/Heading.vue';
import Avatar from '../components/Avatar/Avatar.vue';

const SCOPE = 'data-v-caller';

function scopedParent(child: () => ReturnType<typeof h>): Component {
  return defineComponent({__scopeId: SCOPE, render: child} as Parameters<typeof defineComponent>[0]);
}

describe('useParentScopeAttrs', () => {
  it('puts the caller scope id on Text', () => {
    const wrapper = mount(scopedParent(() => h(Text, {class: 'excerpt'}, () => 'Hello')));
    const el = wrapper.find('.excerpt');
    expect(el.exists()).toBe(true);
    expect(el.attributes()).toHaveProperty(SCOPE);
  });

  it('puts the caller scope id on Heading', () => {
    const wrapper = mount(scopedParent(() => h(Heading, {level: 2, class: 'title'}, () => 'Title')));
    expect(wrapper.find('.title').attributes()).toHaveProperty(SCOPE);
  });

  it('puts the caller scope id on Avatar', () => {
    const wrapper = mount(scopedParent(() => h(Avatar, {name: 'Ada Lovelace', class: 'who'})));
    expect(wrapper.find('.who').attributes()).toHaveProperty(SCOPE);
  });

  it('adds nothing when the caller is not scoped', () => {
    const wrapper = mount(defineComponent({render: () => h(Text, {class: 'plain'}, () => 'x')}));
    expect(Object.keys(wrapper.find('.plain').attributes()).some(name => name.startsWith('data-v-'))).toBe(false);
  });
});
