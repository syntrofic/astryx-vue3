// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
export const specimens = [
  {
    "id": "tokenizer",
    "title": "Tokenizer (in context)",
    "selector": "[aria-label=\"Clear all\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "The trailing clear-all “×” measures 20×20 — expand its hit area to 28 via a ::after inset on the shared InputClearButton (see the core hit-area PR). The per-token remove “×” is 16×16 visually but already passes via a 44px ::after hit area — no change."
  },
  {
    "id": "text",
    "title": "TextInput — clear button",
    "selector": "[aria-label=\"Clear Full name\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "Clear × is 16×16 — this input rolls its own clearButton (no ::after) instead of using the shared InputClearButton (which Typeahead/Tokenizer use and which passes at 28×28). Fix: route through InputClearButton for a 28×28 hit area (visual × unchanged)."
  },
  {
    "id": "number",
    "title": "NumberInput — clear button",
    "selector": "[aria-label=\"Clear Amount\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "Same as TextInput — self-rolled 16×16 clear ×. Adopt the shared InputClearButton (::after inset:-4px → 28×28)."
  },
  {
    "id": "date",
    "title": "DateInput — clear button",
    "selector": "[aria-label=\"Clear Appointment\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "Clear × is 16×16 (self-rolled). Adopt InputClearButton → 28×28. Note: the calendar-toggle glyph beside it is ALSO 16×16 (see next)."
  },
  {
    "id": "calendar",
    "title": "DateInput — calendar toggle",
    "selector": "[aria-label=\"Open calendar\"]",
    "useParent": false,
    "exempt": true,
    "recommendation": "EXEMPT under WCAG 2.5.8 (equivalent control). The 16×16 toggle opens the calendar, but so does clicking the field itself (role=combobox, 442×32 — measured & hit-tested). The function has an equivalent target ≥24, so the small glyph is permitted. No change required — a redundant affordance, not a failure."
  },
  {
    "id": "time",
    "title": "TimeInput — clear button",
    "selector": "[aria-label=\"Clear Start time\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "Self-rolled 16×16 clear ×. Adopt the shared InputClearButton (::after inset:-4px → 28×28)."
  },
  {
    "id": "slider",
    "title": "Slider thumb",
    "selector": "[role=\"slider\"]",
    "useParent": false,
    "exempt": false,
    "recommendation": "Thumb is 20×20 with no hit expansion. Add a ::after inset to reach a 28×28 hit area (visual thumb unchanged)."
  },
  {
    "id": "checkbox",
    "title": "Checkbox (sm, label hidden)",
    "selector": "input[type=\"checkbox\"]",
    "useParent": true,
    "exempt": false,
    "recommendation": "Box is 20×20 on sm. Make the whole box the target (fill the input) and floor to 24×24 on pointer: coarse."
  },
  {
    "id": "radio",
    "title": "Radio (sm, list item)",
    "selector": "input[type=\"radio\"]",
    "useParent": true,
    "exempt": false,
    "recommendation": "Radio circle is 20×20 on sm (24×24 on md, which passes). Make the whole circle the target (fill the input) and floor to 24×24 on pointer: coarse — same fix as Checkbox."
  },
  {
    "id": "switch",
    "title": "Switch (sm, label hidden)",
    "selector": "[role=\"switch\"]",
    "useParent": true,
    "exempt": false,
    "recommendation": "Track is 32×20 — width already passes, only the height fails. Make the whole switch the target (fill the input) and floor the HEIGHT to 24 on coarse; keep the 32px width."
  }
] as const;
