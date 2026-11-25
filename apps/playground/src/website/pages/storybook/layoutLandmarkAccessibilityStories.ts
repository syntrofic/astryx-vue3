// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode, type VNodeChild} from 'vue';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

const subject = {'data-a11y-landmark': ''};
const text = (value: string) => h('span', {'data-a11y-landmark-content': ''}, value);
const body = (value = 'Project body') => h(LayoutContent, null, {default: () => value});
const layout = (slots: Record<string, () => VNodeChild>) => h(Layout, {height: 'auto'}, slots);
const bind = (name: string, region: string, id: string, build: () => VNode) =>
  ({...story(name, () => build), title: `${region} — ${id}`, routeName: id});

export default [
  bind('HeaderBanner', 'LayoutHeader', 'header-banner', () => layout({
    header: () => h(LayoutHeader, {...subject, hasDivider: true, label: 'Product', role: 'banner'}, {default: () => text('Product header')}),
    content: () => body(),
  })),
  bind('ContentMain', 'LayoutContent', 'content-main', () => layout({
    content: () => h(LayoutContent, {...subject, label: 'Project overview', role: 'main'}, {default: () => text('Project body')}),
  })),
  bind('FooterContentinfo', 'LayoutFooter', 'footer-contentinfo', () => layout({
    content: () => body(),
    footer: () => h(LayoutFooter, {...subject, hasDivider: true, label: 'Legal and support', role: 'contentinfo'}, {default: () => text('Terms and help')}),
  })),
  bind('StartEndNavigationRtl', 'LayoutPanel', 'start-end-navigation-rtl', () => h('div', {dir: 'rtl'}, [layout({
    start: () => h(LayoutPanel, {...subject, hasDivider: true, label: 'Project sections', role: 'navigation'}, {default: () => text('Sections')}),
    content: () => body(),
    end: () => h(LayoutPanel, {'data-a11y-landmark-peer': '', hasDivider: true, label: 'Page outline', role: 'navigation'}, {default: () => 'Outline'}),
  })])),
  bind('NestedPanelRegion', 'LayoutPanel', 'nested-panel-region', () => layout({
    content: () => h(LayoutContent, {label: 'Project overview', role: 'main'}, {default: () => layout({
      start: () => h(LayoutPanel, {...subject, hasDivider: true, label: 'Filters', role: 'region'}, {default: () => text('Status filters')}),
      content: () => body('Filtered results'),
    })}),
  })),
];
