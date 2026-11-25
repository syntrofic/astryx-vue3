// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';
import * as layout from './layoutStoryViews';

export default [
  story('Playground', attrs => () => layout.playground({...layout.playgroundArgs, ...attrs}), {
    title: 'Playground', props: layout.playgroundArgs, fullscreenArgs: Object.keys(layout.playgroundArgs),
  }),
  story('BasicCard', () => layout.basicCard, {title: 'Basic Card Layout'}),
  story('WithSidebar', () => layout.withSidebar, {title: 'Layout with Sidebar'}),
  story('DualPanels', () => layout.dualPanels, {title: 'Dual Panel Layout'}),
  story('NoDividers', () => layout.noDividers, {title: 'Without Dividers'}),
  story('FullBleedContent', () => layout.fullBleedContent, {title: 'Full Bleed Content'}),
  story('SectionVariants', () => layout.sectionVariants, {title: 'Section Variants'}),
  story('ContentOnly', () => layout.contentOnly, {title: 'Content Only'}),
  story('ClosedRegions', attrs => () => layout.closedRegions({isOpen: attrs.isOpen === true}), {
    title: 'Closed Regions', props: {isOpen: false}, fullscreenArgs: ['isOpen'],
  }),
  story('ThemedLayout', () => layout.themedLayout, {title: 'Themed Layout (Neutral vs Stone)'}),
  story('OuterPaddingDemo', () => layout.outerPaddingDemo, {title: 'Outer Padding Demonstration'}),
  story('ContentWidthWithDividers', () => layout.contentWidthWithDividers, {title: 'Content Width — Dividers, No Panels'}),
  story('ContentWidthWithStartPanel', () => layout.contentWidthWithStartPanel, {title: 'Content Width — Start Panel'}),
  story('ContentWidthWithBothPanels', () => layout.contentWidthWithBothPanels, {title: 'Content Width — Both Panels'}),
  story('ContentWidthScrollbarPlacement', () => layout.contentWidthScrollbarPlacement, {title: 'Content Width — Scrollbar Placement'}),
  story('ContentWidthNoDividers', () => layout.contentWidthNoDividers, {title: 'Content Width — No Dividers'}),
  story('ContentWidthNarrower', () => layout.contentWidthNarrower, {title: 'Content Width — Narrower Than Container'}),
  story('ContentWidthWider', () => layout.contentWidthWider, {title: 'Content Width — Wider Than Container'}),
  story('WiderThanViewport', () => layout.widerThanViewport, {title: 'No Content Width — Frame Wider Than the Viewport'}),
  story('ContentWidthResponsive', () => layout.contentWidthResponsive, {title: 'Content Width — Responsive Panels'}),
  story('ContentWidthInAppShell', () => layout.contentWidthInAppShell, {title: 'Content Width — Nested in AppShell'}),
  story('NestedInAppShell', () => layout.nestedInAppShell, {title: 'Nested Layout — Inset in AppShell'}),
  story('NestedInAppShellWide', () => layout.nestedInAppShellWide, {title: 'Nested Layout — Inset in AppShell (960px)'}),
  story('ContentInsets', () => layout.contentInsets, {title: 'Content Insets'}),
  story('FooterStates', () => layout.footerStates, {title: 'Footer States'}),
  story('HeaderStates', () => layout.headerStates, {title: 'Header States'}),
  story('PanelStates', () => layout.panelStates, {title: 'Panel States'}),
] satisfies readonly Fixture[];
