// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file topNavPanelMotion.test.ts
 * @output 面板入场动画接共享 motion 层的结构性用例：
 *   播放权从 CSS 交给共享 animator；Reduce Motion 走 `themeReducesMotion`
 */

import {afterEach, describe, expect, it} from 'vitest';
import {
  prepareTopNavPanel,
  playTopNavPanelEntrance,
  stopTopNavPanelMotion,
} from './topNavPanelMotion';

/** 造一个与 Layer 相同的「层根 + 面板内容」结构。 */
function mountPanel(host: HTMLElement = document.body): {
  layer: HTMLElement;
  panel: HTMLElement;
} {
  const layer = document.createElement('div');
  layer.className = 'astryx-layer__root';
  const panel = document.createElement('div');
  panel.className = 'panel-content';
  layer.append(panel);
  host.append(layer);
  return {layer, panel};
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('topNavPanelMotion', () => {
  it('挂载后关闭 CSS 播放，并把面板放到入场起点（opacity 0 / -4px）', () => {
    const {layer, panel} = mountPanel();
    const resolved = prepareTopNavPanel(panel);
    expect(resolved).toBe(layer);
    expect(layer.style.animationName).toBe('none');
    expect(layer.style.transitionProperty).toBe('none');
    expect(layer.style.opacity).toBe('0');
    expect(layer.style.translate).toContain('-4px');
  });

  it('主题降低动效（themeReducesMotion）时面板不升起', () => {
    const themeRoot = document.createElement('div');
    themeRoot.setAttribute('data-astryx-reduced-motion', '');
    document.body.append(themeRoot);
    const {layer, panel} = mountPanel(themeRoot);
    prepareTopNavPanel(panel);
    expect(layer.style.animationName).toBe('none');
    expect(layer.style.translate).not.toContain('-4px');
  });

  it('播放 / 停止不抛错（jsdom 下 animator 走 rAF 退化路径）', () => {
    const {layer, panel} = mountPanel();
    prepareTopNavPanel(panel);
    expect(() => playTopNavPanelEntrance(layer)).not.toThrow();
    expect(() => stopTopNavPanelMotion(layer)).not.toThrow();
  });
});
