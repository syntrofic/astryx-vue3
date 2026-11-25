// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatPastedTextToken 的 tap-stop 契约（官方 useTapStop('mousedown')）：
// 触摸/笔点按取消合成的 mousedown（composer 不抢焦点），鼠标点按不受影响。

import {afterEach, describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import ChatPastedTextToken from './ChatPastedTextToken.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function badge(): HTMLElement {
  return document.body.querySelector('.astryx-badge') as HTMLElement;
}

function pointerDown(pointerType: string): PointerEvent {
  return new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    isPrimary: true,
    pointerType,
  });
}

function mouseDown(): MouseEvent {
  return new MouseEvent('mousedown', {bubbles: true, cancelable: true});
}

describe('ChatPastedTextToken tap-stop', () => {
  it('触摸点按：取消合成的 mousedown', () => {
    mount(ChatPastedTextToken, {
      attachTo: document.body,
      props: {text: 'a long pasted text'},
    });
    badge().dispatchEvent(pointerDown('touch'));
    const event = mouseDown();
    badge().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('笔点按：取消合成的 mousedown', () => {
    mount(ChatPastedTextToken, {
      attachTo: document.body,
      props: {text: 'a long pasted text'},
    });
    badge().dispatchEvent(pointerDown('pen'));
    const event = mouseDown();
    badge().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('鼠标按下：不取消（仍放置光标）', () => {
    mount(ChatPastedTextToken, {
      attachTo: document.body,
      props: {text: 'a long pasted text'},
    });
    badge().dispatchEvent(pointerDown('mouse'));
    const event = mouseDown();
    badge().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
