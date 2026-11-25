// Copyright (c) Meta Platforms, Inc. and affiliates.
export const LAYER_CONSUMERS = [
  'Tooltip',
  'HoverCard',
  'Popover',
  'DropdownMenu',
  'ContextMenu',
  'Selector',
  'ComplexSelector',
  'PowerSearch',
  'Typeahead',
  'MoreMenu',
  'Breadcrumbs overflow',
];

/**
 * The same list, sorted by whether an exit would aid orientation — which is
 * the test the sources actually support, rather than "is it a presence
 * surface".
 *
 * This is a judgement, not a measurement: the generator can see that a
 * component has no exit, and cannot see whether it wants one. Argue with the
 * rows. The three marked `named` are quoted verbatim in the published page as
 * surfaces that may disappear instantly, so those are not a judgement at all.
 */
export const EXIT_TRIAGE: ReadonlyArray<{
  readonly surface: string;
  readonly earns: boolean;
  readonly named?: boolean;
  readonly why: string;
}> = [
  {
    surface: 'Dialog, AlertDialog',
    earns: true,
    why: 'Dismissal reveals the page underneath, and the user chose it deliberately. The published page names a dialog as its own example of an exit worth animating.',
  },
  {
    surface: 'Lightbox',
    earns: true,
    why: 'Full-screen. Without an exit the underlying page reappears with no explanation of where the image went.',
  },
  {
    surface: 'BottomSheet, MobileNav',
    earns: true,
    why: 'Spatially anchored to an edge, so the exit has an obvious direction and the entrance already established it.',
  },
  {
    surface: 'CommandPalette',
    earns: true,
    why: 'Modal and it covers content — but it is also a power-user surface hit many times a day, so this is the row most likely to flip on frequency grounds.',
  },
  {
    surface: 'Tooltip',
    earns: false,
    named: true,
    why: 'The pointer has already left. Highest-frequency surface in the system, so criterion 2 argues against motion here even before orientation does.',
  },
  {
    surface: 'HoverCard',
    earns: false,
    named: true,
    why: 'Same shape as Tooltip: dismissal is a side effect of the user moving somewhere else.',
  },
  {
    surface: 'DropdownMenu, ContextMenu',
    earns: false,
    named: true,
    why: 'The menu has done its job the moment a pick is made, and attention has moved to whatever the pick affected.',
  },
  {
    surface: 'Popover',
    earns: false,
    why: 'Not named on the page, but the same class. Worth a second look if a popover is ever used as a panel rather than a hint.',
  },
  {
    surface: 'Selector, ComplexSelector, MultiSelector, Tokenizer',
    earns: false,
    why: 'Dropdown-class. Attention is on the field and the value that just landed in it, not on the list closing.',
  },
  {
    surface: 'Typeahead, PowerSearch, MoreMenu, Breadcrumbs overflow',
    earns: false,
    why: 'Same. All of these are the user getting somewhere, and the surface closing is not the event.',
  },
];

export const RIGS = [
  {
    title: 'Tooltip',
    subtitle: 'useLayer · highest-frequency surface in the system',
    triggerLabel: 'Hover me',
    trigger: 'hover' as const,
    origin: 'top center',
    question:
      'The published page names tooltips specifically as a surface that may vanish. Does the exit earn its 175ms here, on something seen hundreds of times a day?',
  },
  {
    title: 'HoverCard',
    subtitle: 'useLayer · the most visible instance of the gap',
    triggerLabel: 'Hover a name',
    trigger: 'hover' as const,
    origin: 'top left',
    question:
      'A larger surface travelling the same distance. Judge the scale-from value here rather than on Tooltip — 0.96 reads differently at size.',
  },
  {
    title: 'Popover',
    subtitle: 'useLayer',
    triggerLabel: 'Click me',
    trigger: 'click' as const,
    origin: 'top left',
    question:
      'Click twice quickly. The exit has to retarget rather than restart, or rapid dismissal looks broken.',
  },
  {
    title: 'DropdownMenu',
    subtitle: 'useLayer · submenus too',
    triggerLabel: 'Open menu',
    trigger: 'click' as const,
    origin: 'top left',
    question:
      'A menu snapping shut is the case people notice. Does the exit help, or does it just delay the next click?',
  },
];

export const LAYER_CSS = `.layer {
  opacity: 0;
  transform: scale(0.96) translateY(-4px);
  transform-origin: var(--layer-origin);
  transition:
    opacity   var(--duration-exit) var(--ease-exit),
    transform var(--duration-exit) var(--ease-exit),
    display   var(--duration-exit) allow-discrete,
    overlay   var(--duration-exit) allow-discrete;
}

.layer:popover-open {
  opacity: 1;
  transform: scale(1) translateY(0);
  transition:
    opacity   var(--duration-enter) var(--ease-entry),
    transform var(--duration-enter) var(--ease-entry),
    display   var(--duration-enter) allow-discrete,
    overlay   var(--duration-enter) allow-discrete;
}

@starting-style {
  .layer:popover-open { opacity: 0; transform: scale(0.96) translateY(-4px); }
}`;
export const LAYER_JS = `- setOpen(false);                     // element gone this frame
+ setClosing(true);                   // stops accepting input immediately
+ await Promise.all(
+   el.getAnimations().map(a => a.finished),
+ );
+ setOpen(false);                     // focus return happens here`;
