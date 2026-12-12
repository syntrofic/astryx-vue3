// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {h} from 'vue';
import {describe, expect, it, vi} from 'vitest';
import {CommentPin, type CommentUser} from './index';

const user: CommentUser = {id: 'a', name: 'Ada', src: '/ada.png', kind: 'agent', href: '/ada'};
const props = {label: 'Open annotation', participants: [user] as const};

describe('CommentPin', () => {
  it.each([['sm', 20], ['md', 24], ['lg', 28]] as const)('renders %s faces and a visual highlight without selection semantics', async (size, face) => {
    const html = await renderToString(h(CommentPin, {...props, size, isHighlighted: true}));
    expect(html).toContain('astryx-comment-pin');
    expect(html).toContain('data-highlighted="highlighted"');
    expect(html).not.toContain('aria-pressed');
    expect(html).toContain(`data-size="${face}"`);
    expect(html).toContain('src="/ada.png"');
  });

  it('groups distinct participants and limits the rail to three circles', () => {
    const wrapper = mount(CommentPin, {props: {...props, threadCount: 5, unreadCount: 2,
      participants: [user, user, {id: 'b', name: 'Ben'}, {id: 'c', name: 'Cal'}, {id: 'd', name: 'Dan'}]}});
    expect(wrapper.findAll('.astryx-avatar')).toHaveLength(2);
    expect(wrapper.find('.astryx-avatar-group-overflow').exists()).toBe(true);
    expect(wrapper.get('button').attributes('data-unread')).toBe('unread');
    expect(wrapper.get('.astryx-comment-pin__count').text()).toBe('5');
    wrapper.unmount();
  });

  it('keeps disabled pins focusable and suppresses non-focus callbacks', async () => {
    const onClick = vi.fn();
    const onKeyDown = vi.fn();
    const onFocus = vi.fn();
    const onMouseenter = vi.fn();
    const wrapper = mount(CommentPin, {props: {...props, isDisabled: true, onClick, onKeyDown}, attrs: {onMouseenter, onFocus}});
    const button = wrapper.get('button');
    expect(button.attributes('aria-disabled')).toBe('true');
    expect(button.attributes('disabled')).toBeUndefined();
    await button.trigger('focus');
    await button.trigger('click');
    await button.trigger('mouseenter');
    await button.trigger('keydown', {key: 'Escape'});
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onMouseenter).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('keeps the Lab avatar and selection aliases', async () => {
    const html = await renderToString(h(CommentPin, {...props, isSelected: true, isResolved: true,
      participants: [{id: 'a', name: 'Ada', avatarSrc: '/old.png'}]}));
    expect(html).toContain('src="/old.png"');
    expect(html).toContain('aria-pressed="true"');
  });
});
