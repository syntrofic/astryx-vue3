// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Divider, SideNav, SideNavItem} from '@syntrofic/core';
import {useResizable, type ResizeHandleProps, type UseResizableSingleConfig} from '@syntrofic/core/Resizable';
import {GrabZoneOnShortItems} from './resizableStoryCalendar';
import {CollapsedPanelFixture, CollapsingScrollPanelFixture, propsPanel, slidingPanel, SlidingControlledPanel} from './resizableStoryPanels';
import {content, grip, heading, panel, resizableStory as story, sizeReadout, split, stack, text} from './resizableStorySupport';
import type {Fixture} from './storyCatalog';

const SidebarConfig = {defaultSize: 250, minSize: 150, maxSize: 500};
const sidebarPanel = {hasDivider: false};
const divider = {hasDivider: true, direction: 'horizontal'} as const;
function widthText(size: number) {
  return text(sizeReadout(size));
}
function expandButton(expand: () => void) {
  return h('button', {type: 'button', style: {marginLeft: '8px'}, onClick: expand}, 'Expand');
}

function sidebar(
  name: string, config: UseResizableSingleConfig,
  description?: string, handle?: ResizeHandleProps,
): Fixture {
  return story(name, () => {
    const region = useResizable(config);
    return () => split({
      start: () => [
        panel({width: region.size, ...sidebarPanel}, () => {
          if (name === 'SnapPoints' && region.size <= 60) return text('☰');
          if (name === 'Disabled') return heading('Sidebar (locked)');
          return stack(() => [heading('Sidebar'), widthText(region.size), description ? text(description) : null]);
        }),
        grip(region, handle?.isDisabled ? 'Locked' : 'Resize sidebar', {...divider, ...handle}),
      ],
      content: () => content(() => name === 'HorizontalSplit' ? stack(() => [
        heading('Content'), text('Main content area fills remaining space.'),
      ]) : heading('Content')),
    });
  });
}

const VerticalSplit = story('VerticalSplit', () => {
  const region = useResizable({defaultSize: 250, minSize: 100, maxSize: 350, direction: 'vertical'});
  return () => split({
    header: () => h('div', {style: {height: `${region.size}px`}}, [
      panel({padding: 4, width: '100%'}, () => stack(() => [heading('Editor'), widthText(region.size)])),
      grip(region, 'Resize editor', {direction: 'vertical', hasDivider: true}),
    ]),
    content: () => content(() => stack(() => [
      heading('Terminal'), text('Bottom panel fills remaining space.'),
    ])),
  });
});

const Collapsible = story('Collapsible', () => {
  const region = useResizable({defaultSize: 260, minSize: 180, collapsible: true, collapsedSize: 60});
  return () => split({
    start: () => [
      region.isCollapsed ? null : panel({width: region.size, ...sidebarPanel}, () => stack(() => [
        heading('Sidebar'), widthText(region.size), text('Double-click handle or press Enter to collapse.'),
      ])),
      grip(region, 'Resize sidebar', divider),
    ],
    content: () => content(() => stack(() => [
      heading('Content'),
      text([`Sidebar is ${region.isCollapsed ? 'collapsed' : 'expanded'}.`, region.isCollapsed ? expandButton(region.expand) : null]),
    ])),
  });
});

const ThreePanelIDE = story('ThreePanelIDE', () => {
  const explorer = useResizable({defaultSize: 220, minSize: 150, maxSize: 400});
  const editor = useResizable({defaultSize: 280, minSize: 100, maxSize: 350, direction: 'vertical'});
  return () => split({
    start: () => [
      panel({width: explorer.size, ...sidebarPanel}, () => stack(() => [heading('Explorer'), widthText(explorer.size)])),
      grip(explorer, 'Resize explorer', divider),
    ],
    content: () => content(() => h('div', {style: {display: 'flex', flexDirection: 'column', height: '100%'}}, [
      h('div', {style: {flex: 'none', height: `${editor.size}px`, padding: '16px'}}, [
        stack(() => [heading('Editor'), widthText(editor.size)]),
      ]),
      grip(editor, 'Resize editor', {direction: 'vertical', hasDivider: true}),
      h('div', {style: {flex: 1, padding: '16px'}}, [heading('Terminal')]),
    ]), {padding: 0}),
  });
});

const WithLayout = story('WithLayout', () => {
  const region = useResizable({defaultSize: 260, minSize: 180, maxSize: 450, collapsible: true, collapsedSize: 50});
  return () => split({
    start: () => [
      region.isCollapsed ? null : panel({resizable: region, ...sidebarPanel, role: 'navigation', label: 'Sidebar'},
        () => stack(() => [
          heading('Navigation'), widthText(region.size), h(Divider),
          text('Drag the handle to resize.'), text('Double-click or press Enter to collapse.'),
        ]),
      ),
      grip(region, 'Resize navigation', divider),
    ],
    content: () => content(() => stack(() => [
      heading('Main Content', 3),
      text('LayoutPanel with resizable prop + ResizeHandle with hasDivider.'),
      text(['Sidebar is ', h('strong', region.isCollapsed ? 'collapsed' : 'expanded'),
        region.isCollapsed ? expandButton(region.expand) : null]),
    ], 3)),
  }, 500);
});

const WithAppShell = story('WithAppShell', () => {
  const region = useResizable({
    defaultSize: 260, minSize: 200, maxSize: 400, collapsible: true, collapsedSize: 50, snaps: [56, 260],
  });
  return () => split({
    start: () => [
      region.isCollapsed ? null : panel({width: region.size, ...sidebarPanel, padding: 0}, () =>
        h(SideNav, null, {default: () => [
          h(SideNavItem, {label: 'Home', isSelected: true}), h(SideNavItem, {label: 'Dashboard'}), h(SideNavItem, {label: 'Settings'}),
        ]}),
      ),
      grip(region, 'Resize navigation', divider),
    ],
    content: () => content(() => stack(() => [
      heading('Dashboard', 3), text([sizeReadout(region.size), region.isCollapsed ? ' — Collapsed' : ' — Expanded']),
      text('SideNav width driven by useResizable. Double-click handle to collapse.'),
    ], 3)),
  }, 500);
});

const frame = "<!doctype html><body style='margin:0;font:14px system-ui;display:grid;place-items:center;height:100vh;background:#eef'>Embedded preview</body>";
const WithEmbeddedFrame = story('WithEmbeddedFrame', () => {
  const region = useResizable({defaultSize: 200, minSize: 120, maxSize: 520});
  return () => split({
    start: () => [
      panel({width: region.size, ...sidebarPanel}, () => stack(() => [
        heading('Sidebar'), widthText(region.size), text('Drag right, across the preview, and back.'),
      ])),
      grip(region, 'Resize sidebar', divider),
    ],
    content: () => content(() => h('iframe', {title: 'Preview', srcdoc: frame, style: {width: '100%', height: '100%', border: 0}}), {padding: 0}),
  });
});

const HoverPillOnOverlayHandle = {
  ...story('HoverPillOnOverlayHandle', args => {
    const region = useResizable(SidebarConfig);
    return () => split({
      start: () => [
        panel({width: region.size, ...sidebarPanel}, () => text(`${region.size}px`)),
        grip(region, 'Resize sidebar', {
          direction: 'horizontal', position: 'overlay', isAlwaysVisible: false,
          pillPlacement: args.pillPlacement === 'end' ? 'end' : 'start',
        }),
      ],
      content: () => content(() => heading('Content')),
    }, 400, args.dir === 'rtl' ? 'rtl' : 'ltr');
  }, {pillPlacement: 'start', dir: 'ltr'}),
  rtlAudit: {D5: {physical: 'resize-handle', within: '.astryx-resize-handle-pill'}},
  argOptions: {pillPlacement: ['start', 'end'], dir: ['ltr', 'rtl']},
};

const stories: readonly Fixture[] = [
  sidebar('HorizontalSplit', SidebarConfig, 'Drag the handle to resize. Arrow keys when focused.'),
  VerticalSplit,
  Collapsible,
  ThreePanelIDE,
  sidebar('SnapPoints', {defaultSize: 260, minSize: 56, maxSize: 600, snaps: [56, 160, 260, 400]}, 'Snaps to 56 · 160 · 260 · 400px.'),
  sidebar('HiddenPill', SidebarConfig, 'Pill only appears on hover.', {isAlwaysVisible: false}),
  sidebar('Disabled', {defaultSize: 250, minSize: 150}, undefined, {isDisabled: true}),
  WithLayout,
  WithAppShell,
  WithEmbeddedFrame,
  GrabZoneOnShortItems,
  HoverPillOnOverlayHandle,
  CollapsedPanelFixture,
  CollapsingScrollPanelFixture,
  slidingPanel('SlidingStartPanel', 'start'),
  slidingPanel('SlidingEndPanel', 'end'),
  slidingPanel('SlidingScrolledPanelFixture', 'start', 120, 40),
  slidingPanel('SlidingPanelAtDefaultMinimumFixture', 'start', 50),
  SlidingControlledPanel,
  propsPanel('SlidingPanelWithHookProps', false),
  propsPanel('PanelWithHandBuiltProps', true),
];
export default stories;
