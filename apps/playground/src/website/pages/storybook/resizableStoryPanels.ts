// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {Button} from '@syntrofic/core';
import {useResizable} from '@syntrofic/core/Resizable';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';
import {button, content, grip, heading, panel, resizableStory as story, split, stack, text} from './resizableStorySupport';

function replayPanel(usesOutsideToggle = false): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const pane = await waitForStoryElement(canvas, signal, () =>
      canvas.querySelector<HTMLElement>('[data-testid="sliding-panel"]'),
    );
    const handle = await waitForStoryElement(canvas, signal, () =>
      canvas.querySelector<HTMLElement>('[role="separator"][aria-label="Resize panel"]'),
    );
    const view = canvas.ownerDocument.defaultView;
    if (!view) throw new Error('Expected a resizable panel canvas window');
    const label = usesOutsideToggle ? 'Toggle panel' : 'Close panel';
    const control = await waitForStoryElement(canvas, signal, () =>
      Array.from(canvas.querySelectorAll('button')).find(button =>
        (button.getAttribute('aria-label') ?? button.textContent?.trim()) === label,
      ),
    );
    const focusAfterClose = usesOutsideToggle ? control : handle;
    control.focus();
    control.click();
    await waitForStoryElement(canvas, signal, () =>
      pane.hasAttribute('inert') && pane.getAttribute('aria-hidden') === 'true' &&
      canvas.ownerDocument.activeElement === focusAfterClose ? pane : undefined,
    );
    if (usesOutsideToggle) {
      control.click();
    } else {
      handle.dispatchEvent(new view.KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    }
    await waitForStoryElement(canvas, signal, () =>
      !pane.hasAttribute('inert') && pane.getAttribute('aria-hidden') !== 'true' &&
      Math.abs(pane.getBoundingClientRect().width - 200) < 1 &&
      canvas.ownerDocument.activeElement === focusAfterClose ? pane : undefined,
    );
  };
}

export const CollapsedPanelFixture = story('CollapsedPanelFixture', () => {
  const sidebar = useResizable({defaultSize: 200, collapsible: true, defaultIsCollapsed: true});
  return () => split({
    start: () => [
      panel({resizable: sidebar.props, hasDivider: false, 'data-testid': 'collapsed-start'}, () => [
        heading('Panel'), text('Collapsed with its region.'),
      ]),
      grip(sidebar.props, 'Resize panel'),
    ],
    content: () => content(() => text('The content starts at the handle.'), {'data-testid': 'collapsed-content'}),
    end: () => panel({width: 0, hasDivider: true, 'data-testid': 'collapsed-end'}, () => heading('Details')),
  });
});

export const CollapsingScrollPanelFixture = story('CollapsingScrollPanelFixture', () => {
  const open = ref(true);
  return () => split({
    content: () => content(() => button(open.value ? 'Collapse details' : 'Open details', () => { open.value = !open.value; })),
    end: () => panel({width: open.value ? 240 : 0, hasDivider: true, 'data-testid': 'collapsing-end'}, () =>
      Array.from({length: 40}, (_, index) => h(Button, {key: index, label: `Detail line ${index + 1}`})),
    ),
  });
});

export function slidingPanel(name: string, side: 'start' | 'end', minSize = 120, lineCount = 0) {
  const fixture = story(name, () => {
    const region = useResizable({defaultSize: 200, minSize, maxSize: 320, collapsible: true});
    const pane = () => panel({resizable: region, 'data-testid': 'sliding-panel'}, () => stack(() => [
      heading('Panel'),
      button('Close panel', region.collapse),
      ...Array.from({length: lineCount}, (_, index) => text(`Line ${index + 1}`)),
    ]));
    const handle = () => grip(region, 'Resize panel', {hasDivider: true, isReversed: side === 'end'});
    return () => split({
      [side]: () => side === 'start' ? [pane(), handle()] : [handle(), pane()],
      content: () => content(() => stack(() => [
        text("The content glides with the panel's edge."),
        button('Open panel', region.expand),
        button('Toggle panel', () => (region.isCollapsed ? region.expand() : region.collapse())),
      ]), {'data-testid': 'sliding-content'}),
    });
  });
  return name === 'SlidingStartPanel' || name === 'SlidingEndPanel'
    ? {...fixture, play: replayPanel()} : fixture;
}

export const SlidingControlledPanel = {
  ...story('SlidingControlledPanel', () => {
    const collapsed = ref(false);
    const region = useResizable({
      defaultSize: 200, minSize: 120, maxSize: 320, collapsible: true,
      get isCollapsed() { return collapsed.value; },
      onCollapseChange: next => { collapsed.value = next; },
    });
    return () => split({
      start: () => [
        panel({resizable: region, 'data-testid': 'sliding-panel'}, () =>
          stack(() => [heading('Panel'), button('Close panel', region.collapse)]),
        ),
        grip(region, 'Resize panel', {hasDivider: true}),
      ],
      content: () => content(() => stack(() => [
        text('The parent owns whether the panel is collapsed.'),
        button('Toggle panel', () => { collapsed.value = !collapsed.value; }),
      ]), {'data-testid': 'sliding-content'}),
    });
  }),
  play: replayPanel(true),
};

export function propsPanel(name: string, handBuilt: boolean) {
  const fixture = story(name, () => {
    const region = useResizable({defaultSize: 200, minSize: 120, maxSize: 320, collapsible: true});
    return () => split({
      start: () => [
        panel({resizable: handBuilt ? {...region.props} : region.props, 'data-testid': 'sliding-panel'}, () =>
          stack(() => [heading('Panel'), button('Close panel', region.collapse)]),
        ),
        grip(region, 'Resize panel', {hasDivider: true}),
      ],
      content: () => content(() => stack(() => [
        text("The content glides with the panel's edge."), button('Open panel', region.expand),
      ]), {'data-testid': 'sliding-content'}),
    });
  });
  return {...fixture, play: replayPanel()};
}
