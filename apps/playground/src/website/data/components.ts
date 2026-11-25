/**
 * 生成文件（勿手改）：官方组件清单，供官网 Components 页使用。
 * 数据来源：docs/specs/components/*.json（由官方 doc.mjs 抽取）+ 官方分类顺序。
 * 组件数：174 / 分类数：11。
 * 重新生成：node scripts/gen-website-data.mjs
 */
export interface ComponentEntry {
  name: string;
  displayName: string;
  description: string;
  group: string;
  tier: number;
}
export interface ComponentCategory {
  category: string;
  components: ComponentEntry[];
}
export const COMPONENTS: ComponentCategory[] = [
  {
    "category": "Action",
    "components": [
      {
        "name": "Button",
        "displayName": "Button",
        "description": "Button triggers an action when clicked. Use it for form submissions, confirmations, navigation, or any interaction that needs a clear call to action.",
        "group": "Button",
        "tier": 2
      },
      {
        "name": "ButtonGroup",
        "displayName": "Button Group",
        "description": "ButtonGroup joins related actions into a single connected control. Use it when multiple buttons represent related choices or operations that belong together visually, like copy/cut/paste, or undo/redo.",
        "group": "Button",
        "tier": 2
      },
      {
        "name": "ContextMenu",
        "displayName": "Context Menu",
        "description": "A context menu that appears on right-click at the cursor position. Wraps trigger content as children.",
        "group": "ContextMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenu",
        "displayName": "Dropdown Menu",
        "description": "Action menu with a trigger button and anchored, bottom-sheet, or adaptive presentation.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuCheckboxItem",
        "displayName": "Dropdown Menu Checkbox Item",
        "description": "A checkable menu item (role=\"menuitemcheckbox\") that toggles an independent boolean. Use for on/off options inside a DropdownMenu; for a one-of-N choice use DropdownMenuRadioGroup.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuDivider",
        "displayName": "Dropdown Menu Divider",
        "description": "A horizontal rule separating groups of rows in a compound menu. Renders role=\"separator\", so it is never a stop in the arrow-key order. The data-driven equivalent is the `{type: \"divider\"}` entry in `items`; both modes render this component, so they look and theme identically. Host attributes and DOM handlers (id, data-*, aria-*) reach the separator; its role and orientation stay component-owned.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuGroup",
        "displayName": "Dropdown Menu Group",
        "description": "A group of rows in a compound menu. A visible title names role=\"group\" through aria-labelledby; an omitted title leaves the group unnamed. The heading is not a menuitem, so arrow keys and typeahead skip it. Keep title content non-interactive and place controls in DropdownMenu header or footer. The data-driven equivalent is the `{type: \"section\", title, items}` entry in `items`; both forms share the heading treatment and theme target. Host attributes and DOM handlers (id, data-*, aria-*) reach the group element; its role, and its name while it has a title, stay component-owned.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuItem",
        "displayName": "Dropdown Menu Item",
        "description": "One action or destination row in the pointer presentation of DropdownMenu. The parent menu owns keyboard navigation; the row owns activation, disabled state, destination behavior, content layout, and its theme target. Supported host attributes, DOM handlers, className, style, xstyle, and ref reach or compose on the role=\"menuitem\" root.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuRadioGroup",
        "displayName": "Dropdown Menu Radio Group",
        "description": "A controlled, named single-select group of DropdownMenuRadioItem children (role=\"group\" of menuitemradio). Owns value propagation, close policy, root composition, and the menu inter-item gap; the parent DropdownMenu owns keyboard navigation.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuRadioItem",
        "displayName": "Dropdown Menu Radio Item",
        "description": "A single option in a DropdownMenuRadioGroup (role=\"menuitemradio\"). Must be used inside a DropdownMenuRadioGroup.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "DropdownMenuSubMenu",
        "displayName": "Dropdown Menu Submenu",
        "description": "A single menu row that reveals a nested flyout of its own items. The row adopts DropdownMenuItem semantics (label / icon / description / isDisabled); its children become the flyout content. Opens inline-end with viewport auto-flip; Right/Enter/Space opens and focuses the first item, Left/Escape closes and returns focus to the trigger (Right/Left swap in RTL). On a phone (a coarse pointer, decided when the menu opened) the row drills in instead: its rows replace the menu's rows in the same box, led by a Back row named \"Back to <parent>\", and Back, Escape or ArrowLeft return to the row. Host attributes and DOM event handlers (aria-*, data-*, id) reach the trigger row, the element carrying role=\"menuitem\" and aria-haspopup=\"menu\"; a caller's handlers run after the row's own, except for the keys that open the flyout (the open arrow, Enter, Space) and a click on a disabled row. For data-driven menus, give a menu item a nested `items` array instead of using this component directly.",
        "group": "DropdownMenu",
        "tier": 4
      },
      {
        "name": "IconButton",
        "displayName": "Icon Button",
        "description": "A button that shows only an icon with no visible text. Use IconButton in toolbars, table rows, and compact UI where space is tight and the icon is universally understood.",
        "group": "Button",
        "tier": 2
      },
      {
        "name": "Link",
        "displayName": "Link",
        "description": "A styled anchor for inline and standalone text navigation. Supports external links, underline variants, tooltips, and custom link components for router integration. Use it for navigating between pages or to external URLs.",
        "group": "Link",
        "tier": 1
      },
      {
        "name": "MoreMenu",
        "displayName": "More Menu",
        "description": "MoreMenu is a three-dot button that opens a list of actions. Use it for secondary actions that don't need to be always visible, like in table rows, card headers, or toolbars. Host `data-*` attributes reach the trigger button; its accessible name, `id`, and menu disclosure attributes stay component-owned.",
        "group": "MoreMenu",
        "tier": 4
      },
      {
        "name": "SegmentedControl",
        "displayName": "Segmented Control",
        "description": "Container wrapper providing context (value, onChange, size, isDisabled) to SegmentedControlItem children.",
        "group": "SegmentedControl",
        "tier": 3
      },
      {
        "name": "SegmentedControlItem",
        "displayName": "Segmented Control Item",
        "description": "Individual segment item rendering as a radio button within the segmented control.",
        "group": "SegmentedControl",
        "tier": 3
      },
      {
        "name": "ToggleButton",
        "displayName": "Toggle Button",
        "description": "A button that toggles between pressed and unpressed states. Thin wrapper over Button with controlled toggle pattern, icon swap, and font weight emphasis.",
        "group": "Button",
        "tier": 2
      },
      {
        "name": "ToggleButtonGroup",
        "displayName": "Toggle Button Group",
        "description": "Groups toggle buttons for exclusive (single) or multi-select behavior. Uses discriminated union on type for type-safe value/onChange. Under the touch presentation a press tracks like a menu: press a toggle and slide across the others, and the highlight follows. Only the toggle you lift on toggles, and lifting outside the group toggles nothing. With a finger, each toggle's target grows toward 44 px, up to half the gap to a neighbour, without the toggles growing.",
        "group": "Button",
        "tier": 2
      },
      {
        "name": "Toolbar",
        "displayName": "Toolbar",
        "description": "Toolbar is a horizontal bar with left, center, and right areas. Use it for contextual actions within a content area (above a table, inside a card, or in a panel), not as a page-level header. Set the size once on the toolbar and all buttons, inputs, and tabs inside it match automatically.",
        "group": "Toolbar",
        "tier": 1
      }
    ]
  },
  {
    "category": "Chat",
    "components": [
      {
        "name": "ChatComposer",
        "displayName": "Chat Composer",
        "description": "Layout shell for a chat composer. Arranges named slots (drawer, header, input, footer, send) with chat-radius container, elevation, a keyboard-only editor focus ring, and concentric inner radius for child elements.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatComposerDrawer",
        "displayName": "Chat Composer Drawer",
        "description": "Collapsible drawer panel that sits above the chat input inside ChatComposer. Pass it to the composer's `drawer` slot to show attachments, context chips, or any supplementary content. When `count` is provided the drawer gains a collapse toggle: collapsed state shows the default Badge and label or caller-provided `collapsedSummary`, while expanded state shows all children.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatComposerInput",
        "displayName": "Chat Composer Input",
        "description": "Rich text input for the chat composer. Supports trigger menus (type @ or / to open a typeahead), inline tokens rendered as badges, message history recall with ArrowUp/Down, paste/drop file handling, and a 16px iOS font-size floor to prevent input zoom. Pass it to ChatComposer's input slot when you need more than a plain textarea.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatDictationButton",
        "displayName": "Chat Dictation Button",
        "description": "ChatDictationButton is a toggle button that starts and stops voice dictation inside a chat composer. It pairs with useChatDictation to show a microphone icon when idle and animated frequency bars when listening. Place it in the sendActions slot of ChatComposer.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatLayout",
        "displayName": "Chat Layout",
        "description": "Layout shell for full chat interfaces. Messages flow in normal page flow, composer is fixed to the bottom with a frosted glass dock. Set density (compact/balanced/spacious) to control spacing, message max-width, and blur layer sizing. Includes built-in auto-scroll, a \"New messages\" scroll-to-bottom button, and a frosted glass blur layer behind the composer. By default the layout root is the scroll container; pass scrollRef to delegate scrolling to a parent element or the document body. Where the visual viewport shrinks for the software keyboard, the composer stays on top of the keyboard, and a conversation at its newest message stays there. In Chrome on Android the composer rides Gboard’s slides in step with them. In Safari on iOS (in the browser and as a home-screen app) and in Firefox for Android, it moves above the keyboard once the browser reports it. On a touch screen, in a top-level page, every way into the composer’s text (a tap, the keyboard’s previous and next buttons, Tab, the input’s focus()) focuses it without scrolling the page; under a mouse or inside an iframe the browser’s own focus applies. Where your page sets interactive-widget=resizes-content, Chrome on Android shrinks the page for the keyboard itself and the composer stays above it without moving (see the browser-support guide).",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatLayoutScrollButton",
        "displayName": "Chat Layout Scroll Button",
        "description": "Floating scroll-to-bottom button that appears when the user scrolls away from the latest messages. It fades in as a compact icon button and expands to show a label when new messages arrive. ChatLayout renders this by default: pass a custom element to the scrollButton prop to override, or null to hide it entirely.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatMessage",
        "displayName": "Chat Message",
        "description": "Sender context wrapper: handles avatar, name, metadata, and alignment based on sender role.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatMessageBubble",
        "displayName": "Chat Message Bubble",
        "description": "Styled content container for the chat \"bubble.\" Reads sender from parent ChatMessage context to auto-style the background. Use filled for standard messages and ghost when content needs alignment without a visible boundary. Supports name/metadata slots aligned with bubble padding, and multi-bubble grouping via the group prop for consecutive messages from the same sender.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatMessageList",
        "displayName": "Chat Message List",
        "description": "Presentational message container with density context and infinite scroll support. Provides role=\"log\" with aria-live=\"polite\" for accessibility. A flex spacer pushes messages to the bottom when the list isn't full; set align=\"top\" to start messages at the top instead.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatMessageMetadata",
        "displayName": "Chat Message Metadata",
        "description": "Composable metadata row for chat messages. Renders timestamp, footer content, and delivery status in a single row. Direction reverses for user sender. Omits the row when both slots are omitted or non-rendering scalars and status is omitted.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatSendButton",
        "displayName": "Chat Send Button",
        "description": "Circular send/stop toggle button for the chat composer. Place it inside ChatComposer where it reads context automatically: no wiring needed. When streaming starts, the button switches from a primary send icon to a secondary stop icon. Override any context value via props for standalone or custom usage.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatSystemMessage",
        "displayName": "Chat System Message",
        "description": "Centered system message for non-sender content like date separators, membership changes, and status notices. It is not a chat bubble; it has no avatar, no alignment, and no sender context. Use the divider variant for temporal breaks and default for inline status updates.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatTokenizedText",
        "displayName": "Chat Tokenized Text",
        "description": "Renders a text string with token patterns replaced by inline token content. Wrap any message body inside ChatMessageBubble to turn raw @mentions, #tags, or /commands into styled content. When no non-empty token matches or none are provided, the text renders as-is, so you can use ChatTokenizedText unconditionally on every message.",
        "group": "Chat",
        "tier": 4
      },
      {
        "name": "ChatToolCalls",
        "displayName": "Chat Tool Calls",
        "description": "ChatToolCalls displays tool or function call invocations from an LLM response. Pass an array of calls and the component handles the rest: a single call renders inline, while multiple calls collapse into a summary with the latest call visible at the surface. Use it anywhere an AI agent shows what actions it took.",
        "group": "Chat",
        "tier": 4
      }
    ]
  },
  {
    "category": "Container",
    "components": [
      {
        "name": "Card",
        "displayName": "Card",
        "description": "Card is a bordered, elevated container for discrete, self-contained items: things you could reorder, remove, or interact with independently. Cards are NOT the default layout tool. Most content groups don't need a container at all; spacing and alignment create visual grouping naturally. Only reach for a Card when items need clear interaction boundaries or visual comparison in a grid.",
        "group": "Card",
        "tier": 2
      },
      {
        "name": "Carousel",
        "displayName": "Carousel",
        "description": "Carousel scrolls a row of items horizontally when they overflow the available width. Use it for card grids, image galleries, product lists, or any set of items that should be browsable without taking up the full page.",
        "group": "Carousel",
        "tier": 4
      },
      {
        "name": "ClickableCard",
        "displayName": "Clickable Card",
        "description": "An interactive card for navigation or action targets. Nested interactive elements work independently.",
        "group": "Card",
        "tier": 2
      },
      {
        "name": "Collapsible",
        "displayName": "Collapsible",
        "description": "A primitive that makes any content collapsible: a trigger button toggles visibility of the content area, managing its own state or deferring to a parent CollapsibleGroup.",
        "group": "Collapsible",
        "tier": 4
      },
      {
        "name": "CollapsibleGroup",
        "displayName": "Collapsible Group",
        "description": "Coordinates multiple Collapsible instances so only one (single mode) or any number (multiple mode) can be open at a time. Renders no wrapper DOM element unless dividers are enabled.",
        "group": "Collapsible",
        "tier": 4
      },
      {
        "name": "SelectableCard",
        "displayName": "Selectable Card",
        "description": "A card that toggles between selected and unselected states with an accent border. For navigation use ClickableCard.",
        "group": "Card",
        "tier": 2
      }
    ]
  },
  {
    "category": "Content",
    "components": [
      {
        "name": "Avatar",
        "displayName": "Avatar",
        "description": "Displays a user avatar with image, initials fallback, and optional status indicator.",
        "group": "Avatar",
        "tier": 2
      },
      {
        "name": "AvatarGroup",
        "displayName": "Avatar Group",
        "description": "Stacked avatar display with overlapping layout and optional overflow indicator. Children are Avatar elements.",
        "group": "Avatar",
        "tier": 2
      },
      {
        "name": "AvatarGroupOverflow",
        "displayName": "Avatar Group Overflow",
        "description": "Overflow indicator for AvatarGroup. Shows a compact count for hidden avatars and can render custom count text or act as a button.",
        "group": "Avatar",
        "tier": 2
      },
      {
        "name": "AvatarStatusDot",
        "displayName": "Avatar Status Dot",
        "description": "Size-aware status indicator dot that reads avatar size from context and scales proportionally. Each variant pairs a colour with a distinct built-in shape (filled, ring, minus) so status is never conveyed by colour alone (WCAG 1.4.1).",
        "group": "Avatar",
        "tier": 2
      },
      {
        "name": "Blockquote",
        "displayName": "Blockquote",
        "description": "A quotation block with a rule on its inline-start edge and secondary text color. Use to highlight quoted content, testimonials, or excerpts. The rule and padding are logical, so they move to the right edge in right-to-left locales.",
        "group": "Blockquote",
        "tier": 1
      },
      {
        "name": "Citation",
        "displayName": "Citation",
        "description": "Citations display inline references to external sources. Use them to attribute information within AI-generated responses, articles, or anywhere provenance and source links are needed.",
        "group": "Citation",
        "tier": 4
      },
      {
        "name": "Code",
        "displayName": "Code",
        "description": "Inline code element with a monospace font and muted background. Use it for short code references within prose.",
        "group": "Code",
        "tier": 1
      },
      {
        "name": "CodeBlock",
        "displayName": "Code Block",
        "description": "Fenced code block with syntax highlighting. Use for multi-line code snippets.",
        "group": "CodeBlock",
        "tier": 1
      },
      {
        "name": "EmptyState",
        "displayName": "Empty State",
        "description": "EmptyState shows a placeholder when a content area has no data. Use it for empty lists, zero search results, first-time setups, or cleared inboxes. Always include a title and a next step so the user is not stuck.",
        "group": "EmptyState",
        "tier": 2
      },
      {
        "name": "Heading",
        "displayName": "Heading",
        "description": "Semantic heading component that renders h1-h6 elements with themed styling, themed sizing via type scale tokens, and line-clamp truncation.",
        "group": "Heading",
        "tier": 1
      },
      {
        "name": "Icon",
        "displayName": "Icon",
        "description": "Icons are small visual symbols that represent actions, objects, or concepts. They improve scannability and reinforce meaning alongside text. Supports both direct SVG components and semantic icon names that adapt to the active theme.",
        "group": "Icon",
        "tier": 2
      },
      {
        "name": "Kbd",
        "displayName": "Kbd",
        "description": "Renders a keyboard shortcut as styled key badges. Use Kbd in tooltips, menus, and help text to show key combinations.",
        "group": "Kbd",
        "tier": 1
      },
      {
        "name": "Markdown",
        "displayName": "Markdown",
        "description": "Renders a markdown string as Astryx-styled components. Use Markdown for user-generated content, AI responses, and documentation; it handles headings, lists, tables, code blocks, and citations with consistent styling.",
        "group": "Markdown",
        "tier": 4
      },
      {
        "name": "Text",
        "displayName": "Text",
        "description": "Semantic body text component that renders text with type-based styling from the theme, with optional truncation, decoration, and layout props.",
        "group": "Text",
        "tier": 1
      },
      {
        "name": "Thumbnail",
        "displayName": "Thumbnail",
        "description": "Thumbnail displays a compact, square preview of an image attachment. It shows a shimmer effect while uploading, the image on success, and a placeholder icon when no source is set. Use it in chat composers, file upload lists, or anywhere you need a small image preview with optional remove and click actions.",
        "group": "Thumbnail",
        "tier": 2
      },
      {
        "name": "Timer",
        "displayName": "Timer",
        "description": "Displays a standardized elapsed duration for active work without scheduling a React render on every tick. Elapsed format updates by second below one hour and by minute after one hour; clock format remains second-precise.",
        "group": "Timer",
        "tier": 2
      },
      {
        "name": "Timestamp",
        "displayName": "Timestamp",
        "description": "Timestamp formats a date or time value into human-readable text. Use it to show when something was created, updated, or is scheduled; picking relative for recency, absolute for precision, or auto to let the component decide.",
        "group": "Timestamp",
        "tier": 2
      },
      {
        "name": "Token",
        "displayName": "Token",
        "description": "Token is a small, inline element for representing discrete pieces of associated data, like tags, categories, or selections. Use it to label content, show active filters, or represent removable items like selected recipients in a compose field.",
        "group": "Token",
        "tier": 2
      }
    ]
  },
  {
    "category": "Feedback & Status",
    "components": [
      {
        "name": "Badge",
        "displayName": "Badge",
        "description": "Badge highlights a status or category at a glance. Use it sparingly: only when a value represents a distinct state (Active, Failed) or a grouping tag (Engineering, Design). Most metadata (dates, durations, counts, descriptions) should be plain description text, not badges.",
        "group": "Badge",
        "tier": 2
      },
      {
        "name": "Banner",
        "displayName": "Banner",
        "description": "Banner shows a persistent message at the top of a page or section. Use it for form errors, system updates, maintenance notices, or success confirmations that the user needs to see until they act on it.",
        "group": "Banner",
        "tier": 2
      },
      {
        "name": "InfoTip",
        "displayName": "Info Tip",
        "description": "An info icon that reveals help: a small \"i\" button. Hover and keyboard focus preview the help, and a click, tap, Enter, or Space pins it open until Escape, a second press, a press outside, or focus leaving. Use it next to labels, values, and metrics for permission notes, metric definitions, and field help. Its value over hand-composing Icon inside Tooltip is the pre-wired accessible trigger: a real button with an aria-label, Tab-reachable, tooltip on hover AND focus AND tap, and Escape dismissal. It follows the toggletip pattern: the button reports `aria-expanded=\"true\"` while the help is pinned, and a screen reader hears the help once when it pins. Host `data-*` attributes reach the button; its name and disclosure attributes stay component-owned.",
        "group": "InfoTip",
        "tier": 2
      },
      {
        "name": "ProgressBar",
        "displayName": "Progress Bar",
        "description": "A horizontal bar showing the completion progress of a task. Use it for operations where the duration is known, or as an animated indicator when progress can't be calculated. Supports semantic color variants, value labels, and custom formatting. Under a finger a new value animates as on iOS: linearly, in proportion to how far it moves (a full track takes one second at the theme's default tempo), and the fill keeps a minimum visible length above zero.",
        "group": "ProgressBar",
        "tier": 2
      },
      {
        "name": "Skeleton",
        "displayName": "Skeleton",
        "description": "An animated shimmer placeholder that previews the shape of content while it loads. Use it to build loading screens that match the layout of the real content. For content with unknown dimensions, use Spinner instead.",
        "group": "Skeleton",
        "tier": 2
      },
      {
        "name": "Spinner",
        "displayName": "Spinner",
        "description": "An animated loading indicator for processes with unknown duration, such as data fetching or form submission. Supports visible labels, multiple sizes, and a dark background variant. For content with known dimensions, use Skeleton instead.",
        "group": "Spinner",
        "tier": 2
      },
      {
        "name": "StatusDot",
        "displayName": "Status Dot",
        "description": "A small colored dot that communicates status like online/offline presence or severity levels. Supports five semantic variants and an optional pulse animation. Always pair with a visible text label, as color alone should not carry meaning.",
        "group": "StatusDot",
        "tier": 2
      }
    ]
  },
  {
    "category": "Form Controls",
    "components": [
      {
        "name": "BaseTypeahead",
        "displayName": "Base Typeahead",
        "description": "Composable combobox engine providing a bare input, search, keyboard navigation, and a styled result dropdown. It renders no input wrapper, border, or selected-value token. Typeahead and Tokenizer compose it for standard fields.",
        "group": "Typeahead",
        "tier": 3
      },
      {
        "name": "Calendar",
        "displayName": "Calendar",
        "description": "Calendar lets the user pick a date or date range from a month grid. Use it in booking flows, scheduling UIs, date filters, or anywhere the user needs to see surrounding dates for context.",
        "group": "Calendar",
        "tier": 4
      },
      {
        "name": "CheckboxInput",
        "displayName": "Checkbox Input",
        "description": "CheckboxInput toggles a single on/off value. Use it for settings like \"Enable notifications\", terms acceptance, or opt-in choices. For multiple checkboxes in a group, use CheckboxList instead.",
        "group": "Checkbox",
        "tier": 3
      },
      {
        "name": "CheckboxList",
        "displayName": "Checkbox List",
        "description": "Checkbox group container with field integration for label, description, and status.",
        "group": "Checkbox",
        "tier": 3
      },
      {
        "name": "CheckboxListItem",
        "displayName": "Checkbox List Item",
        "description": "Individual checkbox item with label, description, and end content slot. Works in collection mode (inside a CheckboxList with a value array) or standalone mode (inside List, or inside a CheckboxList without value, such as a select-all item). On a touch screen (a coarse primary pointer), a toggleable row is one press target: a touch on the label, the description or the box itself shows the pressed state on the row and its checkbox together. Where the primary pointer is fine, the box keeps its own press.",
        "group": "Checkbox",
        "tier": 3
      },
      {
        "name": "ComplexSelector",
        "displayName": "Complex Selector",
        "description": "Use ComplexSelector when a selection needs richer custom content than a Selector option row. It is intentionally one component: ComplexSelector owns the field, trigger, popover, focus restore, and changeAction flow, while the content render prop owns the selector-specific accessible structure.",
        "group": "Selector",
        "tier": 3
      },
      {
        "name": "DateInput",
        "displayName": "Date Input",
        "description": "DateInput lets the user type or pick a date from a calendar popover. Use it for scheduling, deadlines, booking dates, or any form field that needs a specific calendar date.",
        "group": "DateInput",
        "tier": 3
      },
      {
        "name": "DateRangeInput",
        "displayName": "Date Range Input",
        "description": "DateRangeInput lets users select a start and end date from a dual-month calendar popover. Use it for filtering data by time period, report generation, analytics dashboards, and booking flows.",
        "group": "DateInput",
        "tier": 3
      },
      {
        "name": "DateTimeInput",
        "displayName": "Date Time Input",
        "description": "DateTimeInput combines date and time selection in one field. With presentation=\"adaptive-native\" (the default), mouse/trackpad devices use Astryx typed fields and popovers, while coarse-pointer devices use browser/OS date and time controls in the same two-segment field. presentation=\"native\" uses both native controls on every pointer; presentation=\"adaptive-bottom-sheet\" keeps Astryx's own surfaces — pointer fields on fine pointers and the coordinated Date/Time bottom sheet on coarse pointers; \"popover\" and \"bottom-sheet\" force one Astryx surface on every pointer. The closed segments stay side by side when at least 400px is available and wrap into full-width rows below 400px, independent of viewport width. Use it for scheduling, event creation, deadline setting, or any form field that needs a specific datetime.",
        "group": "DateInput",
        "tier": 3
      },
      {
        "name": "Field",
        "displayName": "Field",
        "description": "Low-level form field wrapper for custom controls that need a label, description, and optional/required indicators.",
        "group": "Field",
        "tier": 3
      },
      {
        "name": "FieldLabel",
        "displayName": "Field Label",
        "description": "Standalone label group for one control or a caller-labelled group, with optional supporting text, optionality indicators, icon, and tooltip.",
        "group": "Field",
        "tier": 3
      },
      {
        "name": "FieldStatus",
        "displayName": "Field Status",
        "description": "Status message component for form field validation feedback. Messages are announced to screen readers through persistent live regions (assertive for errors, polite otherwise), so conditional mounting is safe.",
        "group": "Field",
        "tier": 3
      },
      {
        "name": "FileInput",
        "displayName": "File Input",
        "description": "FileInput provides file upload with optional drag-and-drop support. Use it for single or multiple file selection with built-in validation for file type, size, and count. Pair with validation status for upload feedback.",
        "group": "FileInput",
        "tier": 3
      },
      {
        "name": "InputGroup",
        "displayName": "Input Group",
        "description": "Groups an input with prefix and suffix addons in one connected row. A focused member stays above its neighbours, so its focus ring shows in full.",
        "group": "Field",
        "tier": 3
      },
      {
        "name": "InputGroupText",
        "displayName": "Input Group Text",
        "description": "A prefix or suffix text element rendered inside InputGroup. Displays text or icons.",
        "group": "Field",
        "tier": 3
      },
      {
        "name": "MultiSelector",
        "displayName": "Multi Selector",
        "description": "A checkbox dropdown for selecting multiple values from a list. Selected items can display as a count, labels, or badges. Use it for filtering or when presenting a finite set of options where multiple choices are needed.",
        "group": "Selector",
        "tier": 3
      },
      {
        "name": "NumberInput",
        "displayName": "Number Input",
        "description": "A form input for numeric values with built-in validation, min/max constraints, and step controls. Use NumberInput for quantities, measurements, percentages, and similar inputs.",
        "group": "NumberInput",
        "tier": 3
      },
      {
        "name": "PowerSearch",
        "displayName": "Power Search",
        "description": "PowerSearch is a structured filter bar where each token represents a field, operator, and value. Use it for complex multi-dimensional filtering when users need to combine multiple search criteria. For simple single-field search, use a text input instead. Host `data-*` attributes, `data-testid` included, reach the primary control: the combobox input in the popover presentation and the trigger button in the sheet presentation. The `components.Token` and `components.Editor` defaults, `PowerSearchToken` and `PowerSearchFilterEditor`, pass them to the token and the editor root.",
        "group": "PowerSearch",
        "tier": 4
      },
      {
        "name": "RadioList",
        "displayName": "Radio List",
        "description": "Radio group container with field integration for label, description, and status.",
        "group": "Radio",
        "tier": 3
      },
      {
        "name": "RadioListItem",
        "displayName": "Radio List Item",
        "description": "Individual radio item with label, description, and content slots. Under a coarse pointer an enabled option’s target grows toward 44 px through an invisible hit area. It never shrinks below the row and stops at half the gap to a closer neighbour; the row keeps its size. That hit area is the row’s `::after`, so decorate a row with a child.",
        "group": "Radio",
        "tier": 3
      },
      {
        "name": "Selector",
        "displayName": "Selector",
        "description": "Dropdown selector for choosing from a list of options.",
        "group": "Selector",
        "tier": 3
      },
      {
        "name": "SelectorOption",
        "displayName": "Selector Option",
        "description": "Helper component for custom item rendering inside an Selector renderOption prop.",
        "group": "Selector",
        "tier": 3
      },
      {
        "name": "Slider",
        "displayName": "Slider",
        "description": "A draggable control for selecting a numeric value or range within defined bounds. Supports single value and range selection, tick marks, custom value formatting, and vertical orientation. Use it when users need to explore a continuous range, such as volume, price, or percentage. Under a finger, on any touch device, it tracks as UISlider does: only the thumb takes a drag, through a target larger than it, the value follows the finger’s travel rather than jumping to it, a release coasts on before `onChangeEnd`, a swipe from the track scrolls the page, and a tap on the track or a mark sets the value when the finger lifts (the thumb springs there). A mouse drag on a thumb tracks the same way, past the same 10 px in any direction, with no lift or coast; a mouse press on the track moves the thumb there, and only a primary click presses. A pen drags as a finger does, claiming only along the track, and its drag ends at the release with no coast. A wheel or a trackpad scroll over the slider goes to whatever scrolls under it.",
        "group": "Slider",
        "tier": 3
      },
      {
        "name": "Switch",
        "displayName": "Switch",
        "description": "A toggle control for on/off states that take effect immediately. Supports labels, descriptions, loading states, and validation. Use it for settings or preferences that apply instantly. For changes requiring a form submission, use a checkbox instead. Under a finger it moves like the iOS switch on every touch screen: a press lifts the thumb, a drag across flips it, lifting the finger commits, and a tap toggles through the browser’s click. The thumb keeps its circle and size on every device, and under a coarse pointer the invisible hit area grows toward 44 × 44 px, stopping halfway to any neighbouring control so a tap goes to the nearer one. With reduced motion on, a change cross-fades on a touch screen and is immediate with a mouse.",
        "group": "Switch",
        "tier": 3
      },
      {
        "name": "TextArea",
        "displayName": "Text Area",
        "description": "TextArea is a multi-line text input for collecting longer-form content like comments, descriptions, or messages. Use it when the expected input spans multiple lines. For shorter, single-line values, use TextInput.",
        "group": "TextArea",
        "tier": 3
      },
      {
        "name": "TextInput",
        "displayName": "Text Input",
        "description": "TextInput collects short-form text like names, emails, or search queries. Use it for single-line values where the expected input is brief. Pair it with validation status to guide users through required or formatted fields.",
        "group": "TextInput",
        "tier": 3
      },
      {
        "name": "TimeInput",
        "displayName": "Time Input",
        "description": "TimeInput uses a browser/OS time picker on coarse pointers by default and Astryx's typed field on fine pointers. It converts values to a standard format and supports arrow-key adjustment on the typed surface. Use it in forms, scheduling flows, or any interface where users need to select a specific time.",
        "group": "TimeInput",
        "tier": 3
      },
      {
        "name": "Tokenizer",
        "displayName": "Tokenizer",
        "description": "Tokenizer is a multi-select input that lets users search, select, and manage multiple items displayed as removable chips. Use it when users need to build a set of selections from a searchable data source, like adding team members, applying tags, or choosing filters.",
        "group": "Tokenizer",
        "tier": 4
      },
      {
        "name": "Typeahead",
        "displayName": "Typeahead",
        "description": "Styled typeahead with label, description, validation, and all field features. Wraps BaseTypeahead with Field for the primary use case.",
        "group": "Typeahead",
        "tier": 3
      },
      {
        "name": "TypeaheadItem",
        "displayName": "Typeahead Item",
        "description": "Default dropdown item renderer for typeahead results. Shows label with optional icon, description, and avatar. Exported for use in custom renderItem implementations.",
        "group": "Typeahead",
        "tier": 3
      }
    ]
  },
  {
    "category": "Layout",
    "components": [
      {
        "name": "AppShell",
        "displayName": "App Shell",
        "description": "AppShell is the page shell for an application. It provides slots for top navigation, side navigation, banners, and main content. Use it as the root wrapper for every page. It handles responsive mobile navigation and skip-to-content automatically. Configure side nav collapse on SideNav with its collapsible prop.",
        "group": "AppShell",
        "tier": 5
      },
      {
        "name": "AspectRatio",
        "displayName": "Aspect Ratio",
        "description": "Maintains a fixed width-to-height ratio for its children as its container resizes. Use it for media containers like videos, images, thumbnails, or any content that needs consistent proportions. It takes its width from the container and derives its height from the ratio, so it needs an ancestor with a definite width.",
        "group": "AspectRatio",
        "tier": 1
      },
      {
        "name": "Center",
        "displayName": "Center",
        "description": "Center aligns content to the middle of its container. Use it for empty states, loading screens, login forms, or any content that should sit in the center of the available space.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "Divider",
        "displayName": "Divider",
        "description": "A visual separator that divides content into distinct sections. Use to create clear boundaries between groups of related content, or to demarcate interactive regions within a layout.",
        "group": "Divider",
        "tier": 1
      },
      {
        "name": "FormLayout",
        "displayName": "Form Layout",
        "description": "A layout container that arranges form fields with consistent spacing and direction. FormLayout handles where fields go, not state or submission. Wrap it in a native <form> for that; <form> has no Astryx replacement, so it stays a plain element. Supports vertical (default), horizontal, and horizontal-labels directions, and can be nested to mix them.",
        "group": "Layout",
        "tier": 3
      },
      {
        "name": "Grid",
        "displayName": "Grid",
        "description": "Grid container with fixed or responsive columns; `{minWidth, max}` reflows, a number never does.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "GridSpan",
        "displayName": "Grid Span",
        "description": "Grid item that spans multiple columns or rows.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "HStack",
        "displayName": "HStack",
        "description": "",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "Layout",
        "displayName": "Layout",
        "description": "General five-slot layout primitive for arranging header, start, content, end, and footer regions.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "LayoutContent",
        "displayName": "Layout Content",
        "description": "Scrollable main content area.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "LayoutFooter",
        "displayName": "Layout Footer",
        "description": "Bottom bar for action bars, pagination, and status bars.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "LayoutHeader",
        "displayName": "Layout Header",
        "description": "Top bar for page titles, app bars, and toolbars.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "LayoutPanel",
        "displayName": "Layout Panel",
        "description": "Sidebar for navigation, settings, or inspector panels.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "ScrollableArea",
        "displayName": "Scrollable Area",
        "description": "Provides a native scroll viewport and a real observed content box. The viewport enters the tab order only while a requested logical axis is effectively scrollable, and containment applies only to effective axes.",
        "group": "ScrollableArea",
        "tier": 1
      },
      {
        "name": "Section",
        "displayName": "Section",
        "description": "Section is the correct way to create page regions and group related content on a page. Use it for settings groups, form sections, sidebar areas, or any time you need visual separation between parts of a page. If you are tempted to use a Card for a page section, use Section instead.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "Stack",
        "displayName": "Stack",
        "description": "Stack arranges items in a row or column with consistent spacing. Use the gap prop to control the space between items.",
        "group": "Layout",
        "tier": 1
      },
      {
        "name": "VStack",
        "displayName": "VStack",
        "description": "",
        "group": "Layout",
        "tier": 1
      }
    ]
  },
  {
    "category": "Navigation",
    "components": [
      {
        "name": "BreadcrumbItem",
        "displayName": "Breadcrumb Item",
        "description": "Individual breadcrumb item that renders as a link when href is provided, or as plain text for the current page.",
        "group": "Breadcrumbs",
        "tier": 2
      },
      {
        "name": "Breadcrumbs",
        "displayName": "Breadcrumbs",
        "description": "Navigation container that renders a <nav> with an ordered list of breadcrumb items.",
        "group": "Breadcrumbs",
        "tier": 2
      },
      {
        "name": "MobileNav",
        "displayName": "Mobile Nav",
        "description": "A slide-out drawer for mobile navigation. MobileNav is the mobile counterpart to SideNav and accepts the same children. Use it on narrow viewports where a persistent sidebar is not practical. Inside AppShell, use MobileNavToggle as the trigger; it reads state from context automatically.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "NavIcon",
        "displayName": "Nav Icon",
        "description": "NavIcon is a circular icon container with an accent-colored background. Use it in navigation headers such as TopNavHeading and PageNavHeader to visually identify a section or application.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "Outline",
        "displayName": "Outline",
        "description": "A table-of-contents sidebar for documentation pages, help centers, wikis, and long settings pages. Use it for navigation within a single page, not for app routes. Features a sliding indicator track that animates to the active heading. Each link is in the normal Tab order, and Enter/Space activate.",
        "group": "Outline",
        "tier": 4
      },
      {
        "name": "Pagination",
        "displayName": "Pagination",
        "description": "Pagination lets users step through pages of content. Place it below a table, list, or card grid so users can move forward and backward through results. Pick a variant to match the context: numbered pages for data tables, a count for large lists, compact for tight spaces, or dots for carousels.",
        "group": "Pagination",
        "tier": 4
      },
      {
        "name": "SideNav",
        "displayName": "Side Nav",
        "description": "Container with five zones: header, topContent, children (scrollable), footer, and footerIcons. Supports collapsible and resizable modes.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "SideNavCollapseButton",
        "displayName": "Side Nav Collapse Button",
        "description": "Toggle button for sidenav collapse. Place inside SideNav (reads context automatically) or outside it (hand the same controlled collapsible config to both). Renders as an icon-only ghost button by default.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "SideNavHeading",
        "displayName": "Side Nav Heading",
        "description": "Product/suite/account heading with smart interaction boundary logic for links and a menu popover.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "SideNavItem",
        "displayName": "Side Nav Item",
        "description": "Navigation item with icon, selected state, optional end content, and nesting support via children.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "SideNavSection",
        "displayName": "Side Nav Section",
        "description": "Section grouping with an optional title, subtitle, and end content.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "Step",
        "displayName": "Step",
        "description": "Individual step within a Stepper. Renders a progress-bar segment, an indicator, and a label with optional description. Progress (completed/active/not-started) is derived from the parent Stepper's activeStep and this step's step index.",
        "group": "Stepper",
        "tier": 4
      },
      {
        "name": "Stepper",
        "displayName": "Stepper",
        "description": "Steppers display progress through a sequence of logical and numbered steps. Use them for multi-step workflows like forms, onboarding flows, or checkout processes where users need to see their position and the steps ahead. Rendered as an ordered list (not a navigation landmark).",
        "group": "Stepper",
        "tier": 4
      },
      {
        "name": "Tab",
        "displayName": "Tab",
        "description": "Individual tab item that renders as a button or an anchor link, with selected-state styling and optional icons.",
        "group": "Tabs",
        "tier": 4
      },
      {
        "name": "TabList",
        "displayName": "Tab List",
        "description": "Tab strip that provides TabListContext (value, onChange, size) to Tab and TabMenu children; a nav landmark, or the WAI-ARIA tabs pattern where role=\"tablist\" asks for it.",
        "group": "Tabs",
        "tier": 4
      },
      {
        "name": "TabMenu",
        "displayName": "Tab Menu",
        "description": "Overflow menu trigger that opens a dropdown of additional tab options, showing the selected option's label as the trigger text. Host attributes and DOM event handlers (id, aria-*, data-*, drag and drop) reach the trigger button, not the popup or its options. The button keeps its role, tab stop, and menu disclosure attributes.",
        "group": "Tabs",
        "tier": 4
      },
      {
        "name": "TopNav",
        "displayName": "Top Nav",
        "description": "Main navigation bar container with slot-based layout. Children are accepted as an alias for startContent.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavHeading",
        "displayName": "Top Nav Heading",
        "description": "Product/suite/account heading for the TopNav heading slot. Supports smart interaction boundary logic: logo, heading text, superheading/subheading with independent links, and an optional menu popover with automatic chevron indicator.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavItem",
        "displayName": "Top Nav Item",
        "description": "Navigation link item for use in TopNav startContent: renders as an anchor with hover and selected states.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavMegaMenu",
        "displayName": "Top Nav Mega Menu",
        "description": "Navigation item that displays a full-width mega menu panel on hover. Uses a slots API with items and featured props. TopNavMegaMenuItem renders itself in both desktop and mobile drawer modes. Supports inline collapsible drawer via render mode context.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavMegaMenuFeaturedCard",
        "displayName": "Top Nav Mega Menu Featured Card",
        "description": "Standard featured card for the TopNavMegaMenu featured slot. Provides a consistent card with optional image, title, description, and CTA link.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavMegaMenuItem",
        "displayName": "Top Nav Mega Menu Item",
        "description": "An individual item inside an TopNavMegaMenu. Renders itself in both desktop (popover grid) and mobile drawer modes via render mode context.",
        "group": "Navigation",
        "tier": 5
      },
      {
        "name": "TopNavMenu",
        "displayName": "Top Nav Menu",
        "description": "Navigation item that displays a hover-triggered popover menu with rich items containing an icon, title, and optional description.",
        "group": "Navigation",
        "tier": 5
      }
    ]
  },
  {
    "category": "Overlay",
    "components": [
      {
        "name": "AlertDialog",
        "displayName": "Alert Dialog",
        "description": "A modal dialog that asks the user to confirm a destructive action.",
        "group": "Dialog",
        "tier": 4
      },
      {
        "name": "BottomSheet",
        "displayName": "Bottom Sheet",
        "description": "A mobile touch sheet that rises from the bottom edge, with animated entrance and exit, a grab handle, optional drag-to-resize snap points, and purpose-controlled dismissal. Like Dialog, it is a padded container: content starts at the theme's bottom-sheet padding (--spacing-4 by default), and a lone Section child or bleed children such as Table and Divider align against it. At the top the content always starts below the grab bar's 24px band, which is not padding a child escapes, so the first row never sits under the bar; scrolled content passes beneath it. A sheet always owns a native <dialog>; inside the deprecated BottomSheetSwitcher the switcher presents and closes that dialog as the flow moves between steps. In both modes, ref and shared DOM props target the visual panel <div>. Sheets stack: a sheet opened while another is open sits on top of it, the covered sheet stays mounted and recedes, and one scrim covers the page. A sheet that closes as another opens in the same update is replaced by it, with the step-to-step handoff a multi-step flow needs.",
        "group": "BottomSheet",
        "tier": 4
      },
      {
        "name": "BottomSheetSwitcher",
        "displayName": "Bottom Sheet Switcher",
        "description": "Deprecated: write each step as its own BottomSheet with isOpen, controlled by one state value that names the open step. Closing the top sheet and opening the next in the same update, from a control inside the open step, runs the same replace handoff (see BottomSheet, Replacing a sheet), with no sheetId and no switcher; a step changed from a control outside the flow (a page control, or code after focus left the step) closes and opens with ordinary push and pop motion. BottomSheetSwitcher keeps working until a future minor release removes it: a flow used on its own behaves as released (with three fixes: a toast raised from a step renders above the flow and can be pressed, under reduced motion its steps follow the reduced-motion rule, and a step with a hasAutoFocus field opens on that field in every browser), and a flow stacked with other sheets is one level of the stack (it recedes and is blocked when covered, shares the one scrim, and stands down from dismissal while covered). Modal and hasScrim={false} flows migrate the same way. Coordinates multiple BottomSheets as a mutually exclusive flow. One activeSheet ID selects the only interactive sheet; during a handoff, the new sheet enters above the inert previous sheet. If the new sheet is shorter, the previous sheet simultaneously moves down until their top edges align, then fades after both transforms complete. Each child sheet renders its own native <dialog>: a modal flow presents each sheet with showModal(), as a standalone modal sheet does, so the browser supplies modality (the page is inert and focus stays in the top-layer dialog, so both hold across a handoff) and the switcher holds the shared body scroll lock once for the whole modal flow. A no-scrim flow presents each sheet with show() inside the isolated flow wrapper of the switcher, which orders the step dialogs with local values; this differs from a standalone hasScrim={false} sheet, which is hosted in the top layer as a manual popover with no page-level z-index, and it is one reason to migrate. The switcher coordinates the rest: one scrim paints at a time, focus returns to the element that opened the flow, its ref, id, and data-testid resolve to the dialog hosting the active sheet, and its other dialog props and handlers apply to every sheet dialog.",
        "group": "BottomSheet",
        "tier": 4
      },
      {
        "name": "CommandPalette",
        "displayName": "Command Palette",
        "description": "Root component. Manages open state, search, keyboard navigation, and composition slots.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteEmpty",
        "displayName": "Command Palette Empty",
        "description": "Empty state display for the results area. CommandPalette renders it automatically when a search returns no results, or when there is no query and bootstrap() returns nothing.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteFooter",
        "displayName": "Command Palette Footer",
        "description": "Footer with keyboard guidance. CommandPalette renders the default arrow, Enter, and Escape hints automatically.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteGroup",
        "displayName": "Command Palette Group",
        "description": "Visual grouping with a heading label. Place inside CommandPaletteList.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteInput",
        "displayName": "Command Palette Input",
        "description": "Search input slot. Auto-focuses on mount. Wires to command palette context when used inside CommandPalette.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteItem",
        "displayName": "Command Palette Item",
        "description": "One option in a command palette result list. CommandPalette context supplies selection, highlight, identity, and close behavior.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "CommandPaletteList",
        "displayName": "Command Palette List",
        "description": "Scrollable results container. Renders as a listbox standalone, and inside CommandPalette while selectable results exist. Contains CommandPaletteItem and CommandPaletteGroup children.",
        "group": "CommandPalette",
        "tier": 4
      },
      {
        "name": "Dialog",
        "displayName": "Dialog",
        "description": "Modal dialog using the native <dialog> element. Modal and inline content starts with theme body text defaults. Ancestor surface/group membership ends as a whole, including group-owned state. Explicit props and unrelated contexts remain unchanged. Place intentional groups and complete required providers inside the dialog. With reduced motion the dialog never slides or scales in: on a touch screen it fades in, in 200 ms or less, and with a mouse it appears at once. On a phone or tablet (a coarse primary pointer), a tap or a drag that lands while the dialog is still entering reaches nothing, and the dialog finishes entering; keys and assistive technology stay live, and a mouse or a trackpad still clicks: at once when it was the last pointer used, otherwise once it moves.",
        "group": "Dialog",
        "tier": 4
      },
      {
        "name": "DialogHeader",
        "displayName": "Dialog Header",
        "description": "Header for dialogs with a title, optional subtitle, close button, and start/end content slots.",
        "group": "Dialog",
        "tier": 4
      },
      {
        "name": "Drawer",
        "displayName": "Drawer",
        "description": "Side panel that floats above page content, using the native <dialog> element. Slides in from the inline start or end edge; full height, never reflows the layout underneath. Like Dialog, it is a container: set padding (or a theme's drawer padding) and a lone Section child or bleed children such as Table and Divider align against that inset. The default inset is --spacing-4 (16px), as in Dialog.",
        "group": "Drawer",
        "tier": 4
      },
      {
        "name": "DrawerHeader",
        "displayName": "Drawer Header",
        "description": "Header for drawers with a title, optional subtitle, close button, and start/end content slots. Same API as DialogHeader.",
        "group": "Drawer",
        "tier": 4
      },
      {
        "name": "HoverCard",
        "displayName": "Hover Card",
        "description": "HoverCard shows additional information when the user hovers or focuses a trigger element. Use it for profile cards, link summaries, or inline definitions where the user needs more context without navigating away.",
        "group": "HoverCard",
        "tier": 4
      },
      {
        "name": "Lightbox",
        "displayName": "Lightbox",
        "description": "A fullscreen overlay for viewing images and videos at full resolution. Supports single-item and gallery modes with prev/next navigation and swiping, optional zoom and pan for images, and native video controls.",
        "group": "Lightbox",
        "tier": 4
      },
      {
        "name": "Overlay",
        "displayName": "Overlay",
        "description": "Overlay layers action or supporting content over media, cards, video, or other bounded surfaces with an optional scrim and reveal behavior. Host attributes and DOM handlers (id, data-*, aria-*) reach the root element.",
        "group": "Overlay",
        "tier": 2
      },
      {
        "name": "Popover",
        "displayName": "Popover",
        "description": "A click-triggered overlay anchored to a button or trigger element. Use it for secondary actions, inline confirmations, or supplementary information that does not warrant a full dialog. For hover previews use HoverCard, for brief helper text use Tooltip. Under a finger (a coarse primary pointer), it is presented like a native popover: it grows out of its trigger and shrinks back into it on the theme’s motion tokens; with reduced motion it cross-fades, opacity only, in 200 ms or less.",
        "group": "Popover",
        "tier": 2
      },
      {
        "name": "Toast",
        "displayName": "Toast",
        "description": "Toast shows a brief, non-blocking notification to confirm an action or present temporary information; show one with `const showToast = useToast()`, which needs no provider or mounted ToastViewport: inside LayerProvider (or a ToastViewport) it uses that viewport, and otherwise the first toast mounts a fallback viewport on document.body with a development warning. Use it for scenarios where the user needs feedback but not a decision, such as saving, deleting, or changing a status. For production use, prefer the `useToast()` hook; it handles positioning, stacking, auto-dismiss, and deduplication via `ToastViewport`. Only the viewport announces a toast: a `Toast` rendered on its own, as in a preview, is not a live region and announces nothing. Toasts stay within viewport and safe-area gutters, wrap long message content, and enter, exit, or swipe-dismiss toward their configured top or bottom edge. The vertical swipe uses the same spatial model as placement motion: top Toasts leave upward and bottom Toasts leave downward. Swipe waits for dominant edge-directed intent before cancelling native touch movement and reports the existing manual dismissal reason. Pen is supported as direct-contact input; mouse drag is excluded to avoid conflicting with desktop text selection, where the visible close control remains available. Set `isAutoHide: false` explicitly when an action or message must remain available. The `Toast` component renders the visual toast element inline and is useful for previews, documentation, and static showcases where the viewport lifecycle is not needed. Host `data-*` attributes on `Toast` reach the toast element; its role, live-region attributes, and theme attributes stay component-owned.",
        "group": "Toast",
        "tier": 4
      },
      {
        "name": "Tooltip",
        "displayName": "Tooltip",
        "description": "A short text hint that appears on hover or focus, anchored to a trigger element. Use it to describe icon-only buttons, show the full text of truncated labels, or provide supplementary context without cluttering the UI.",
        "group": "Tooltip",
        "tier": 2
      }
    ]
  },
  {
    "category": "Table & List",
    "components": [
      {
        "name": "Item",
        "displayName": "Item",
        "description": "A single, flexible item primitive that unifies the \"start content + label + description + end content\" pattern across Astryx. Use it wherever you need a structured row: dropdown menus, selectors, contact lists, notifications, file browsers, and activity feeds.",
        "group": "Item",
        "tier": 2
      },
      {
        "name": "List",
        "displayName": "List",
        "description": "List container with density, dividers, and header support.",
        "group": "List",
        "tier": 4
      },
      {
        "name": "ListItem",
        "displayName": "List Item",
        "description": "List item with label, description, start/end content slots, and interactive patterns.",
        "group": "List",
        "tier": 4
      },
      {
        "name": "MetadataList",
        "displayName": "Metadata List",
        "description": "Container for metadata items with column layout, orientation, and collapse support.",
        "group": "MetadataList",
        "tier": 4
      },
      {
        "name": "MetadataListItem",
        "displayName": "Metadata List Item",
        "description": "A single labeled metadata value within a MetadataList.",
        "group": "MetadataList",
        "tier": 4
      },
      {
        "name": "OverflowList",
        "displayName": "Overflow List",
        "description": "A horizontal list that automatically hides items when they exceed the available width. Use OverflowList for breadcrumbs, toolbars, tag lists, or any row that needs to collapse gracefully at smaller sizes.",
        "group": "OverflowList",
        "tier": 1
      },
      {
        "name": "Table",
        "displayName": "Table",
        "description": "Styled, data-driven table with density, dividers, hover highlight, striped rows, and named plugin support. T must extend Record<string, unknown>.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableBody",
        "displayName": "Table Body",
        "description": "<tbody> wrapper for children mode. Holds the data rows. A row must sit inside a section: <table> cannot contain a <tr> directly, because the HTML parser inserts an implied <tbody> when it parses server-rendered markup and React does not when it renders on the client, so rows written straight into Table mismatch on hydration. The data-driven data={...} mode renders this element itself; in children mode it is yours to supply.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableCell",
        "displayName": "Table Cell",
        "description": "<td> wrapper that reads TableContext to apply density padding, font size, and divider borders when used inside Table.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableFooter",
        "displayName": "Table Footer",
        "description": "<tfoot> wrapper for children mode. Holds summary or total rows beneath the body. A row must sit inside a section: <table> cannot contain a <tr> directly, because the HTML parser inserts an implied <tbody> when it parses server-rendered markup and React does not when it renders on the client, so the two trees mismatch on hydration. Children mode only: the data-driven data={...} path renders a header and a body, never a footer.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableHeader",
        "displayName": "Table Header",
        "description": "<thead> wrapper for children mode. Holds the header row, whose cells are TableHeaderCell. A row must sit inside a section: <table> cannot contain a <tr> directly, because the HTML parser inserts an implied <tbody> when it parses server-rendered markup and React does not when it renders on the client, so the two trees mismatch on hydration. The data-driven data={...} mode renders this element itself whenever columns are supplied; in children mode it is yours to supply.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableHeaderCell",
        "displayName": "Table Header Cell",
        "description": "<th> wrapper that reads TableContext to apply density padding, semibold weight, secondary text color, and divider borders when used inside Table.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableRow",
        "displayName": "Table Row",
        "description": "<tr> wrapper that reads TableContext to apply striped, hover, and divider styles when used inside Table.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TableSelectionToolbar",
        "displayName": "Table Selection Toolbar",
        "description": "Selection-aware bulk-action surface built on Toolbar. Pass selectionState from useTableSelectionState so count, visibility, and complete clearing stay synchronized with the Table selection plugin. When the app keeps its own selection, such as every row matching a query across server pages, it passes its own TableSelectionState instead (see the example). The component owns no table or sticky layout: place it in flow or apply caller-owned positioning through xstyle.",
        "group": "Table",
        "tier": 4
      },
      {
        "name": "TreeList",
        "displayName": "Tree List",
        "description": "An expandable tree structure for displaying hierarchical data with branch connector lines. Use it for file explorers, nested category browsers, or any interface that visualizes parent-child relationships. Under a finger, expanding a row glides the rows below it while its children fade in on the same timing, and a collapse plays it back; pass an `animatedLayout` handle for content after the tree to glide too.",
        "group": "TreeList",
        "tier": 4
      }
    ]
  },
  {
    "category": "Utility",
    "components": [
      {
        "name": "InternationalizationProvider",
        "displayName": "Internationalization Provider",
        "description": "Wraps your app to set the active locale and (optionally) merge additional translation catalogs + per-locale overrides. Astryx components inside the subtree resolve their strings against this context. If no provider is present, components fall back to the shipped English defaults.",
        "group": "Utilities",
        "tier": 0
      },
      {
        "name": "LinkProvider",
        "displayName": "Link Provider",
        "description": "Wraps your app to replace the default <a> tag with a framework-specific link component (e.g. Next.js Link) for client-side routing across all Astryx components.",
        "group": "Utilities",
        "tier": 1
      },
      {
        "name": "MediaTheme",
        "displayName": "Media Theme",
        "description": "Provides token overrides for content rendered on inverted surfaces: media overlays, scrims, toasts, and tooltips. The base behavior flips color-scheme so all light-dark() tokens resolve to the correct side. Only a small set of tokens need explicit overrides beyond that. Themes can further customize component appearance on media surfaces via onDark/onLight in defineTheme(), with both token overrides (e.g. \"--color-accent\": \"#90CAF9\") and component overrides (e.g. ghost buttons get a border on dark surfaces).",
        "group": "Utilities",
        "tier": 0
      },
      {
        "name": "Theme",
        "displayName": "Theme",
        "description": "Wraps a subtree with a specific Astryx theme. For static production themes, use `astryx theme build` and import the generated CSS plus built theme object for first-paint and SSR performance. Use runtime `defineTheme()` when themes are dynamic or for prototyping. `defineTheme` accepts a `tokens` object whose keys are CSS custom property names (always prefixed with `--`). Common token names include `--color-accent`, `--color-background-surface`, `--color-background-body`, `--color-text-primary`, `--color-text-secondary`, `--radius-container`, `--spacing-1` through `--spacing-6`. Values can be a string (same for light/dark) or a `[light, dark]` tuple. Example: ```ts import {defineTheme} from '@astryxdesign/core/theme'; const myTheme = defineTheme({ name: 'ocean', tokens: { '--color-accent': ['#0077B6', '#48CAE4'], '--color-background-surface': ['#F0F8FF', '#0A1628'], '--color-text-primary': ['#0A1317', '#FFFFFF'], '--radius-container': '16px', }, }); ```",
        "group": "Utilities",
        "tier": 0
      },
      {
        "name": "VisuallyHidden",
        "displayName": "VisuallyHidden",
        "description": "Renders content in the accessibility tree while hiding it visually. Use for accessible names on icon-only controls, aria-live announcement regions, and supplementary screen-reader context. Deliberately has no styling props; the whole point is to stay invisible. `xstyle` is still accepted and ignored, only so code written against 0.7.2 keeps compiling; a planned minor removes it.",
        "group": "VisuallyHidden",
        "tier": 1
      }
    ]
  }
];
export const COMPONENT_COUNT = 174;
