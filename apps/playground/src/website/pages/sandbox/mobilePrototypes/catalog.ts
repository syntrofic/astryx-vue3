// Copyright (c) Meta Platforms, Inc. and affiliates.
// Mobile prototype catalog from Astryx Sandbox 0.7.17 (MIT).

export const PROTOTYPE_CATEGORIES = ['Blocks migration', 'Enhancement'] as const;
export type PrototypeCategory = (typeof PROTOTYPE_CATEGORIES)[number];

export interface Prototype {
  id: string;
  name: string;
  category: PrototypeCategory;
  change: string;
  interaction: string;
  features?: readonly {title: string; description: string}[];
  showTablet?: boolean;
  tabletCaption?: string;
  tabletTall?: boolean;
  hasAlternative?: boolean;
  altLabel?: string;
  altCaption?: string;
  altTabletCaption?: string;
  hasAnalysis?: boolean;
}

export const PROTOTYPES: readonly Prototype[] = [
  {
    id: 'bottom-sheet',
    name: 'Bottom Sheet',
    category: 'Blocks migration',
    change: 'The base primitive for mobile overlays.',
    interaction:
      'Slides up from the bottom over a scrim. Dismiss by tapping the scrim or dragging the grabber down. Supports hug, capped-scroll, and pinned-tall heights.',
    features: [
      {
        title: 'Velocity-projected dismissal',
        description:
          'A fast flick down dismisses from any position; a slow, short drag springs back.',
      },
      {
        title: 'Scroll ↔ drag hand-off',
        description:
          'The grabber always drags; the scrollable body only drags the sheet when it is scrolled to the top.',
      },
      {
        title: 'Drag the grabber to dismiss',
        description:
          'Pull the handle down past ~25% of the sheet height to close. Upward drag is clamped at rest on a single-detent sheet.',
      },
      {
        title: 'Modal by default; non-modal is scenario-specific',
        description:
          'Almost every sheet is modal — a scrim dims and blocks the page. Non-modal (no scrim) is not a per-sheet toggle; it is reserved for sheets that must coexist with live background content, primarily the persistent peek. See the peek demo.',
      },
      {
        title: 'Tap-scrim to dismiss',
        description:
          'On modal sheets the dimmed backdrop closes on tap and its opacity fades as the sheet is dragged down. Non-modal sheets dismiss via the grabber only.',
      },
      {
        title: 'Back-to-dismiss (Android)',
        description:
          'The system Back gesture / button closes the sheet first (via the History API) instead of navigating away. Try the browser Back button here.',
      },
      {
        title: 'Three heights',
        description:
          'Hug content, capped (scrolls internally), or pinned tall for streaming content — the developer picks one per use case.',
      },
      {
        title: 'Opt-in draggable detents',
        description:
          'Browse-style sheets can define snap points (e.g. medium ↔ full) and open at a default detent. Release velocity-projects to the nearest detent; dismiss only from the lowest.',
      },
      {
        title: 'Min-height peek detent',
        description:
          'The lowest detent can be a small peek (Apple Maps / Music). A casual drag parks at the peek; dragging or flicking the handle past it closes the sheet — the grabber is the only close affordance. Paired with non-modal so the background stays interactive while it is parked.',
      },
      {
        title: 'Safe-area aware',
        description:
          'Bottom inset keeps footers and rows clear of the iOS home indicator.',
      },
    ],
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px, centered',
    hasAnalysis: true,
  },
  {
    id: 'drawer',
    name: 'Drawer',
    category: 'Blocks migration',
    change: 'Edge panel.',
    interaction:
      'Slides in from a screen edge as a full-height overlay (capped ~85% width) with a scrim, rather than pushing page content.',
    features: [
      {
        title: 'Close (×) on contextual panels, not nav',
        description:
          'Canonical Material: a start-side navigation drawer has no × (it’s paired with the menu button; dismiss via swipe, scrim-tap, or Back). A contextual end-side side sheet does get a header × since it isn’t tied to one launcher.',
      },
      {
        title: 'Standard drawer collapses, not closes (tablet)',
        description:
          'On a wide screen the drawer is standard/permanent — part of the page, not a modal. It has no close (×); a menu toggle collapses it and content reflows to full width. See the tablet preview.',
      },
      {
        title: 'Swipe-to-dismiss with velocity',
        description:
          'Drag the panel toward its edge; on release we project by velocity and dismiss past ~40% of the width, otherwise it springs back open.',
      },
      {
        title: 'Edge-swipe-to-open',
        description:
          'Swipe inward from the start edge (the grip) to open the navigation drawer — the prototype stand-in for a production edge-drag hand-off.',
      },
      {
        title: 'Scrim tracks the drag',
        description:
          'The dimmed backdrop is fully opaque at rest and fades toward transparent as the panel is dragged off-screen, so it reads as connected to the gesture.',
      },
      {
        title: 'Single-axis gesture',
        description:
          'Only horizontal moves drag the panel; vertical moves fall through to native content scroll (touch-action: pan-y plus axis detection), so there is no scroll↔drag fight.',
      },
      {
        title: 'Start & end sides',
        description:
          'Start edge for navigation, end edge for contextual panels like filters. One drawer at a time — opening one closes the other; never a drawer on a drawer.',
      },
      {
        title: 'Back-to-dismiss (Android)',
        description:
          'The system Back gesture / button closes the drawer first (via the History API) instead of navigating away. Try the browser Back button here.',
      },
      {
        title: 'Width cap with trailing gap',
        description:
          'Capped at ≤320px (max 85%) so a sliver of the scrim stays visible — it reads as a temporary overlay, not a new screen.',
      },
      {
        title: 'Safe-area aware',
        description:
          'Top and bottom insets keep nav rows clear of the status bar and home indicator.',
      },
    ],
    showTablet: true,
    tabletCaption: 'Tablet · standard drawer, always visible beside content',
    hasAnalysis: true,
  },
  {
    id: 'dialog',
    name: 'Dialog',
    category: 'Blocks migration',
    change: 'Bottom sheet. Alert dialogs still use dialogs.',
    interaction:
      'Regular dialogs present as a bottom sheet. Alert dialogs stay centered modals and are not swipe-dismissible — a decision is required.',
    showTablet: true,
    tabletCaption: 'Tablet · dialog sheet caps at 640px, centered',
  },
  {
    id: 'layout-panel',
    name: 'Layout / LayoutPanel',
    category: 'Blocks migration',
    change: 'Server-safe hideBelow / showBelow.',
    interaction:
      'A side-by-side panel is hidden below the breakpoint (server-safe, no hydration flash). Detail becomes a pushed full-screen view with a back affordance.',
    showTablet: true,
    tabletCaption: 'Tablet · list + detail side by side',
  },
  {
    id: 'selector',
    name: 'Selector',
    category: 'Blocks migration',
    change:
      'Bottom sheet, height hugs the option list; long lists open at a medium detent and drag up to full.',
    interaction:
      'Tapping the field opens a bottom sheet. A short list hugs its options; a long list opens at a medium detent and can be dragged up to full height for browsing.',
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px, centered',
  },
  {
    id: 'multiselector',
    name: 'MultiSelector',
    category: 'Blocks migration',
    change:
      'Bottom sheet with checkboxes; hug/capped for short lists, opt-in medium↔full detents for long ones.',
    interaction:
      'Checkboxes for multi-select, applied on confirm via a pinned footer. Long, browse-style lists open at a medium detent and drag up to full; short lists stay hug/capped.',
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px; detents drag to full',
  },
  {
    id: 'typeahead',
    name: 'Typeahead',
    category: 'Blocks migration',
    change:
      'Bottom sheet, pinned tall (search results stream in — stable height avoids resize-on-keystroke).',
    interaction:
      'Pinned-tall sheet with a sticky search field. Results stream in async; a skeleton holds the space so the sheet never resizes mid-type.',
    showTablet: true,
    tabletCaption: 'Tablet · pinned-tall sheet caps at 640px',
  },
  {
    id: 'powersearch',
    name: 'PowerSearch',
    category: 'Blocks migration',
    change: 'Bottom sheet, pinned tall (search results are unstable).',
    interaction:
      'Pinned-tall sheet for building structured filter tokens (field → value). Height is fixed because results are unstable while composing.',
    showTablet: true,
    tabletCaption: 'Tablet · pinned-tall sheet caps at 640px',
  },
  {
    id: 'dateinput',
    name: 'DateInput',
    category: 'Blocks migration',
    change:
      'Bottom sheet with a vertical month scroll; opens at a medium detent and drags up to full.',
    interaction:
      'Tapping the field opens a bottom sheet with months stacked in a vertical scroll under a sticky weekday header. It opens at a medium detent and can be dragged up to full height to scroll through more months; picking a day confirms and closes.',
    showTablet: true,
    tabletCaption: 'Tablet · two months side by side',
  },
  {
    id: 'datetimeinput',
    name: 'DateTimeInput',
    category: 'Blocks migration',
    change:
      'Bottom sheet with a Date / Time switch (iOS compact-picker pattern); one picker at a time on both phone and tablet.',
    interaction:
      'Date and time are separate targets: a Date / Time switch beside the title reveals one picker at a time. Pick a day, then tap Time to choose an hour; Confirm stays pinned and enables once both are chosen. The tablet keeps the same switch — the Date view shows two months side by side and the Time view a wider grid.',
    showTablet: true,
    tabletCaption: 'Tablet · same switch, two months + wider time grid',
  },
  {
    id: 'daterangeinput',
    name: 'DateRangeInput',
    category: 'Blocks migration',
    change:
      'Bottom sheet with a vertical month scroll (Airbnb / Material mobile pattern); opens at a medium detent and drags up to full.',
    interaction:
      'Months stack in a vertical scroll, each with its own title and a sticky weekday header; the range highlight flows across months. One selection spans any two months. It opens at a medium detent and can be dragged up to full height to see more months at once; Apply stays pinned and enables once a full range is selected. On a wide sheet two months sit side by side (desktop range-picker pattern).',
    showTablet: true,
    tabletCaption: 'Tablet · two months side by side',
  },
  {
    id: 'formlayout',
    name: 'FormLayout',
    category: 'Blocks migration',
    change: 'Single-column, labels above, below breakpoint.',
    interaction:
      'Multi-column forms collapse to a single column with labels above every control and full-width, comfortably-sized inputs.',
    showTablet: true,
    tabletCaption: 'Tablet · multi-column form',
  },
  {
    id: 'tokenizer',
    name: 'Tokenizer',
    category: 'Blocks migration',
    change:
      'H-scroll tag row + pinned-tall sheet for suggestions (search-driven).',
    interaction:
      'Existing tokens sit in a horizontally scrolling row (no wrap reflow). Adding opens a pinned-tall, search-driven suggestions sheet.',
    showTablet: true,
    tabletCaption: 'Tablet · pinned-tall sheet caps at 640px',
  },
  {
    id: 'popover',
    name: 'Popover',
    category: 'Enhancement',
    change: 'Sheet fallback when content is large (defaults to hug height).',
    interaction:
      'Small popovers stay anchored to the trigger. When content is large it falls back to a bottom sheet so nothing is clipped by the viewport; the sheet defaults to hug height, sized to its content.',
    showTablet: true,
    tabletCaption:
      'Tablet · small popover stays anchored; large content still a sheet',
  },
  {
    id: 'dropdownmenu',
    name: 'DropdownMenu',
    category: 'Enhancement',
    change: 'Anchored popover → bottom sheet (defaults to hug height).',
    interaction:
      'The anchored menu becomes a bottom sheet of the same items; it defaults to hug height, sized to its commands.',
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px, centered',
  },
  {
    id: 'moremenu',
    name: 'MoreMenu',
    category: 'Enhancement',
    change: 'Bottom sheet (defaults to hug height).',
    interaction:
      'The three-dot overflow trigger opens a bottom sheet; it defaults to hug height, sized to its commands.',
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px, centered',
  },
  {
    id: 'contextmenu',
    name: 'ContextMenu',
    category: 'Enhancement',
    change: 'Bottom sheet (long-press already supported).',
    interaction:
      'Long-press a target to open a bottom sheet of contextual actions.',
    showTablet: true,
    tabletCaption: 'Tablet · sheet caps at 640px, centered',
  },
  {
    id: 'hovercard',
    name: 'HoverCard',
    category: 'Enhancement',
    change: 'Explicit touch trigger (today unguarded).',
    interaction:
      'Because hover doesn’t exist on touch, the card needs an explicit tap trigger to open, anchored to the trigger.',
    showTablet: true,
    tabletCaption: 'Tablet · card stays anchored to its trigger',
  },
  {
    id: 'infotip',
    name: 'InfoTip',
    category: 'Enhancement',
    change: 'Tap-to-open, same contract as Tooltip.',
    interaction:
      'Tap the info icon to open the tip; it shares the Tooltip contract for dismissal.',
    showTablet: true,
    tabletCaption: 'Tablet · tip stays anchored to its trigger',
  },
  {
    id: 'pagination',
    name: 'Pagination',
    category: 'Enhancement',
    change: 'Full page range — the same control on phone and tablet.',
    interaction:
      'Pagination shows the full page range (numbered pages with ellipsis) on both phone and tablet.',
    showTablet: true,
    tabletCaption: 'Tablet · full page range',
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    category: 'Enhancement',
    change:
      'Tap-to-toggle if no interactive content (today fully suppressed on touch).',
    interaction:
      'A text-only tooltip becomes tap-to-toggle so the hint stays reachable on touch devices.',
    showTablet: true,
    tabletCaption: 'Tablet · tip stays anchored to its trigger',
  },
  {
    id: 'table',
    name: 'Table',
    category: 'Enhancement',
    change: 'Reflow: priority columns + card-stack (not just h-scroll).',
    interaction:
      'Wide tables reflow into a card stack that keeps priority columns (name + status) prominent and demotes the rest to labelled fields.',
    showTablet: true,
    tabletCaption: 'Tablet · full table, all columns',
  },
  {
    id: 'tablefilter',
    name: 'Table filter',
    category: 'Enhancement',
    change: 'Bottom sheet (filtering plugin).',
    interaction:
      'A Filter button (with active-count badge) opens the filtering plugin controls in a bottom sheet with Reset and Show-results actions.',
    showTablet: true,
    tabletCaption: 'Tablet · real Table, non-modal live filter',
    hasAlternative: true,
    altLabel: 'Alternative · side drawer',
    altCaption: 'Phone · 390px',
    altTabletCaption: 'Tablet · non-modal side drawer',
  },
];
