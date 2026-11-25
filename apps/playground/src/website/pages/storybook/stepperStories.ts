// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Fragment, h, ref, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Icon, type IconName} from '@syntrofic/core/Icon';
import {Popover} from '@syntrofic/core/Popover';
import {Step, Stepper, type StepProps, type StepperProps} from '@syntrofic/core/Stepper';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

type Row = Omit<StepProps, 'step'> & {
  customIndicator?: () => VNode;
  content?: () => VNodeChild;
  end?: () => VNode;
};
type StepContent = string | Row;

function steps(rows: readonly StepContent[]) {
  return rows.map((entry, step) => {
    const row: Row = typeof entry === 'string' ? {label: entry} : entry;
    const {customIndicator, content, end, ...props} = row;
    return h(Step, {step, key: row.label, ...props}, {
      ...(content ? {default: content} : {}),
      ...(customIndicator ? {indicator: customIndicator} : {}),
      ...(end ? {'end-content': end} : {}),
    });
  });
}
function stepper(rows: readonly StepContent[], props: StepperProps & {'data-testid'?: string}, grouped = false) {
  return h(Stepper, props, {default: () => grouped ? h(Fragment, null, steps(rows)) : steps(rows)});
}
function box(style: CSSProperties, children: VNodeChild[]) { return h('div', {style}, children); }
function max(maxWidth: number | undefined, children: VNodeChild[]) {
  return maxWidth == null && children.length === 1
    ? children[0] as VNode
    : box({maxWidth: maxWidth == null ? undefined : maxWidth + 'px'}, children);
}
function text(value: string, type: 'label' | 'body' = 'label') {
  return h(Text, {type}, {default: () => value});
}
function titled(name: string, title: string, setup: () => () => VNode) {
  return story(name, setup, {title});
}
function controlled(name: string, title: string, render: (active: number, setActive: (index: number) => void) => VNode, initial: number) {
  return titled(name, title, () => {
    const active = ref(initial);
    return () => render(active.value, index => { active.value = index; });
  });
}
function simple(name: string, title: string, initial: number, rows: readonly StepContent[], props: Omit<StepperProps, 'activeStep'>, width?: number) {
  return controlled(name, title, (activeStep, onStepClick) =>
    max(width, [stepper(rows, {...props, activeStep, onStepClick})]), initial);
}
function button(label: string, onClick?: () => void, variant: 'primary' | 'secondary' = 'primary') {
  return h(Button, {label, onClick, variant});
}
function numbered(labels: string[]) {
  return labels.map(label => ({label, indicator: 'number' as const}));
}

const defaultStory = simple('Default', 'Default', 2, [
  {label: 'Create workspace', description: 'Name and configure your workspace'},
  {label: 'Invite team members', description: 'Add collaborators by email'},
  {label: 'Set up integrations', description: 'Connect Slack, GitHub, Jira'},
  {label: 'Import data', description: 'Bring in existing projects'},
  {label: 'Launch', description: 'Go live with your team'},
], {orientation: 'vertical'}, 400);

const defaultHorizontal = simple('DefaultHorizontal', 'Default — Horizontal', 1, [
  'Workspace',
  'Team',
  'Integrations',
  'Import',
  'Launch',
], {orientation: 'horizontal'}, 700);

const numberedVertical = simple('NumberedVertical', 'Numbered — Deploy Pipeline', 2, [
  {label: 'Push to main', description: 'Merge your pull request', indicator: 'number'},
  {label: 'Run CI checks', description: 'Lint, type-check, test', indicator: 'number'},
  {label: 'Build container', description: 'Docker image to registry', indicator: 'number'},
  {label: 'Deploy to staging', description: 'Verify in staging environment', indicator: 'number'},
  {label: 'Promote to production', description: 'Canary → full rollout', indicator: 'number'},
], {orientation: 'vertical'}, 400);

const numberedHorizontal = simple('NumberedHorizontal', 'Numbered — Horizontal Checkout', 1, [
  {label: 'Cart', indicator: 'number'},
  {label: 'Shipping', indicator: 'number'},
  {label: 'Payment', indicator: 'number'},
  {label: 'Confirm', indicator: 'number'},
], {orientation: 'horizontal'}, 600);

const statusVertical = simple('StatusVertical', 'Status — Account Verification', 3, [
  {label: 'Email verified', description: 'alice@example.com', status: 'success'},
  {label: 'Phone verified', description: '+1 (555) 012-3456', status: 'success'},
  {label: 'Identity document', description: 'Passport upload failed', status: 'error'},
  {label: 'Address verification', description: 'Pending review', status: 'accent'},
  {label: 'Background check', description: 'Skipped', isOptional: true},
  'Account activated',
], {orientation: 'vertical'}, 400);

const statusAllStates = simple('StatusAllStates', 'Status — Semantic Colors Reference', 5, [
  {label: 'Accent', description: '--color-accent', status: 'accent'},
  {label: 'Success', description: '--color-icon-success', status: 'success'},
  {label: 'Warning', description: '--color-icon-warning', status: 'warning'},
  {label: 'Error', description: '--color-icon-error', status: 'error'},
  {label: 'Default (no status)', description: 'progress-derived color'},
], {orientation: 'vertical'}, 400);

const minimalVertical = simple('MinimalVertical', 'Minimal — Interview Process', 2, [
  {label: 'Phone screen', description: '30 min with recruiter', indicator: 'none'},
  {label: 'Technical interview', description: '1 hour coding session', indicator: 'none'},
  {label: 'System design', description: '45 min whiteboard', indicator: 'none'},
  {label: 'Team match', description: 'Meet potential teammates', indicator: 'none'},
  {label: 'Offer', indicator: 'none'},
], {orientation: 'vertical'}, 400);

const minimalHorizontal = simple('MinimalHorizontal', 'Minimal — Video Upload', 1, [
  {label: 'Upload', indicator: 'none'},
  {label: 'Details', indicator: 'none'},
  {label: 'Audience', indicator: 'none'},
  {label: 'Publish', indicator: 'none'},
], {orientation: 'horizontal'}, 500);

const twoSteps = simple('TwoSteps', 'Edge — Two Steps', 0, [
  'Before',
  'After',
], {orientation: 'horizontal'}, 400);

const manySteps = simple('ManySteps', 'Edge — Seven Steps (Horizontal)', 3, [
  {label: 'Idea', indicator: 'number'},
  {label: 'Design', indicator: 'number'},
  {label: 'Build', indicator: 'number'},
  {label: 'Test', indicator: 'number'},
  {label: 'Review', indicator: 'number'},
  {label: 'Deploy', indicator: 'number'},
  {label: 'Monitor', indicator: 'number'},
], {orientation: 'horizontal'});

const disabledSteps = simple('DisabledSteps', 'Edge — Disabled Steps', 1, [
  'Basic info',
  'Permissions',
  {label: 'Admin settings', description: 'Requires admin role', isDisabled: true},
  'Confirm',
], {orientation: 'vertical'}, 400);

const optionalSteps = simple('OptionalSteps', 'Edge — Optional + Skipped', 3, [
  'Basic profile',
  {label: 'Profile photo', description: 'Skipped', isOptional: true},
  {label: 'Connect socials', isOptional: true},
  'Preferences',
  'All done',
], {orientation: 'vertical'}, 400);

const longLabels = simple('LongLabels', 'Edge — Long Labels & Descriptions', 1, [
  {label: 'Configure your development environment', description: 'Install dependencies, set up local database, configure environment variables'},
  {label: 'Create initial data migration', description: 'Define schema, seed data, and run migrations against staging'},
  {label: 'Submit for code review', description: 'Open pull request and address reviewer feedback'},
], {orientation: 'vertical'}, 400);

const onTrackVertical = simple('OnTrackVertical', 'On-Track — Vertical', 2, [
  'Create workspace',
  'Invite team members',
  'Set up integrations',
  'Import data',
  'Launch',
], {orientation: 'vertical', indicatorPosition: 'on-track'}, 400);

const onTrackHorizontal = simple('OnTrackHorizontal', 'On-Track — Horizontal', 2, [
  {label: 'Cart', indicator: 'number'},
  {label: 'Shipping', indicator: 'number'},
  {label: 'Payment', indicator: 'number'},
  {label: 'Review', indicator: 'number'},
  {label: 'Confirm', indicator: 'number'},
], {orientation: 'horizontal', indicatorPosition: 'on-track'}, 700);

const onTrackVerticalDescriptions = simple('OnTrackVerticalDescriptions', 'On-Track — Vertical (with description)', 2, [
  {label: 'Create workspace', description: 'Name and configure your workspace'},
  {label: 'Invite team members', description: 'Add collaborators by email'},
  {label: 'Set up integrations', description: 'Connect Slack, GitHub, Jira'},
  {label: 'Import data', description: 'Bring in existing projects'},
  {label: 'Launch', description: 'Go live with your team'},
], {orientation: 'vertical', indicatorPosition: 'on-track'}, 400);

const onTrackHorizontalDescriptions = simple('OnTrackHorizontalDescriptions', 'On-Track — Horizontal (with description)', 2, [
  {label: 'Cart', indicator: 'number', description: 'Review your items'},
  {label: 'Shipping', indicator: 'number', description: 'Where to deliver'},
  {label: 'Payment', indicator: 'number', description: 'Card or PayPal'},
  {label: 'Review', indicator: 'number', description: 'Confirm details'},
  {label: 'Confirm', indicator: 'number', description: 'Place your order'},
], {orientation: 'horizontal', indicatorPosition: 'on-track'}, 760);

const onTrackStatus = simple('OnTrackStatus', 'On-Track — Status Colors', 3, [
  {label: 'Email verified', description: 'alice@example.com', status: 'success'},
  {label: 'Phone verified', description: '+1 (555) 012-3456', status: 'success'},
  {label: 'Identity document', description: 'Passport upload failed', status: 'error'},
  {label: 'Address verification', description: 'Pending review', status: 'accent'},
  {label: 'Background check', isOptional: true},
  'Account activated',
], {orientation: 'vertical', indicatorPosition: 'on-track'}, 400);

const onTrackHorizontalManySteps = simple('OnTrackHorizontalManySteps', 'On-Track — Horizontal, Many Steps', 3, [
  {label: 'Idea', indicator: 'number'},
  {label: 'Design', indicator: 'number'},
  {label: 'Build', indicator: 'number'},
  {label: 'Test', indicator: 'number'},
  {label: 'Review', indicator: 'number'},
  {label: 'Deploy', indicator: 'number'},
  {label: 'Monitor', indicator: 'number'},
], {orientation: 'horizontal', indicatorPosition: 'on-track'});

const customXStyle = simple('CustomXStyle', 'Customization — xstyle + accessible label', 1, [
  {label: 'Cart', indicator: 'number'},
  {label: 'Shipping', indicator: 'number'},
  {label: 'Payment', indicator: 'number'},
  {label: 'Confirm', indicator: 'number'},
], {orientation: 'horizontal', label: 'Checkout progress', xstyle: {padding: '24px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-container)'}}, 520);

const positions = ['separated', 'on-track'] as const;
const vertical = {orientation: 'vertical'} as const;
const onTrack = {indicatorPosition: 'on-track'} as const;
const indicatorComparison = controlled('IndicatorComparison', 'Indicator Modes — Side by Side', (activeStep, onStepClick) => {
  const labels = ['Account', 'Profile', 'Settings', 'Review', 'Done'];
  const icons: IconName[] = ['info', 'search', 'wrench', 'clock', 'check'];
  const modes: {label: string; rows: StepContent[]}[] = [
    {label: 'Auto (default)', rows: labels},
    {label: 'Number', rows: numbered(labels)},
    {label: 'Custom indicator', rows: labels.map((label, index) => ({
      label, customIndicator: () => h(Icon, {icon: icons[index]!, size: 'sm'}),
    }))},
    {label: 'None', rows: labels.map(label => ({label, indicator: 'none'}))},
  ];
  return box({display: 'flex', gap: '48px'}, modes.map(mode => max(280, [
    text(mode.label), stepper(mode.rows, {activeStep, onStepClick, ...vertical}),
  ])));
}, 2);

const withContentSlot = controlled('WithContentSlot', 'With Content — Multi-Step Form', (activeStep, onStepClick) => {
  const form = (children: VNode[]) => box({display: 'flex', flexDirection: 'column', gap: '12px'}, children);
  const actions = (children: VNode[]) => box({display: 'flex', gap: '8px'}, children);
  const labels = ['Project details', 'Environment', 'Deploy', 'Done'];
  const content = [
    () => form([
      h(TextInput, {label: 'Project name', placeholder: 'My awesome project', value: ''}),
      h(TextInput, {label: 'Repository URL', placeholder: 'https://github.com/...', value: ''}),
      box({}, [button('Continue', () => onStepClick(1))]),
    ]),
    () => form([
      h(TextInput, {label: 'Node version', placeholder: '20', value: ''}),
      h(TextInput, {label: 'Build command', placeholder: 'npm run build', value: ''}),
      actions([button('Back', () => onStepClick(0), 'secondary'), button('Continue', () => onStepClick(2))]),
    ]),
    () => form([
      text('Ready to deploy. This will create a production build and push to your configured hosting.', 'body'),
      actions([button('Back', () => onStepClick(1), 'secondary'), button('Deploy now', () => onStepClick(3))]),
    ]),
  ];
  return max(480, [stepper(numbered(labels).map((row, index) => ({
    ...row, content: activeStep === index ? content[index] : undefined,
  })), {activeStep, onStepClick, ...vertical})]);
}, 0);

const contentSlotAlignment = titled('ContentSlotAlignment', 'With Content — Alignment', () => () =>
  box({display: 'flex', gap: '48px', flexWrap: 'wrap'}, positions.map(indicatorPosition =>
    box({width: '320px'}, [
      text(indicatorPosition + ', spacious'),
      stepper(['Contact details', {label: 'Billing address', description: 'Used for invoices and tax',
        content: () => box({display: 'flex', flexDirection: 'column', gap: '12px'}, [
          h(TextInput, {label: 'Street', placeholder: '1 Hacker Way', value: ''}),
          box({}, [button('Save address')]),
        ]),
      }, 'Review'], {activeStep: 1, ...vertical, indicatorPosition, density: 'spacious'}),
    ]),
  )),
);

const densityComparison = controlled('DensityComparison', 'Density — Compact / Balanced / Spacious', (activeStep, onStepClick) =>
  box({display: 'flex', gap: '48px'}, (['compact', 'balanced', 'spacious'] as const).map(density => max(250, [
    text(density[0]!.toUpperCase() + density.slice(1)),
    stepper(numbered(['Account', 'Profile', 'Payment', 'Review']), {activeStep, onStepClick, ...vertical, density}),
  ]))), 1);

const onTrackGapInLayer = titled('OnTrackGapInLayer', 'On-Track — Gap Stops at a Layer', () => {
  const isOpen = ref(true);
  const options = {activeStep: 1, ...vertical, ...onTrack};
  return () => box({maxWidth: '400px', '--step-connector-gap': '6px'}, [
    stepper(['Create workspace', {label: 'Set up integrations', content: () =>
      h(Popover, {label: 'Integration steps', isOpen: isOpen.value, placement: 'end',
        onOpenChange: (value: boolean) => { isOpen.value = value; }},
      {default: () => button('Integration steps', undefined, 'secondary'),
        content: () => stepper(['Connect', 'Map fields', 'Sync'], options)}),
    }, 'Launch'], options),
  ]);
});

const onTrackComparison = controlled('OnTrackComparison', 'On-Track — vs Separated', (activeStep, onStepClick) => {
  const rows = [
    {label: 'Account', description: 'Basic details'}, {label: 'Profile', description: 'About you'},
    {label: 'Settings', description: 'Preferences'}, {label: 'Review', description: 'Confirm details'},
  ];
  return box({display: 'flex', gap: '64px'}, positions.map(indicatorPosition => max(280, [
    text(indicatorPosition === 'separated' ? 'separated (current)' : indicatorPosition),
    stepper(rows, {activeStep, onStepClick, ...vertical, indicatorPosition}),
  ])));
}, 2);

const endContent = simple('EndContent', 'Slots — endContent (trailing badges)', 2, [
  {label: 'Draft', description: 'Written 2 days ago', end: () => h(Badge, {variant: 'success', label: 'Done'})},
  {label: 'Review', description: '2 approvals required', end: () => h(Badge, {variant: 'info', label: '2 pending'})},
  {label: 'Publish', description: 'Scheduled for Monday', end: () => h(Badge, {variant: 'warning', label: 'Blocked'})},
  'Archive',
], vertical, 440);

const stepAdvance = controlled('StepAdvance', 'Motion — Step Advance', (activeStep, onStepClick) => {
  const rows = numbered(['Cart', 'Shipping', 'Payment', 'Review', 'Confirm']);
  const withContent = rows.map((row, index) => ({
    ...row, content: index === 2 ? () => text('Applied at checkout.', 'body') : undefined,
  }));
  return box({display: 'flex', flexDirection: 'column', gap: '32px'}, [
    box({display: 'flex', flexDirection: 'column', gap: '8px'}, [
      box({display: 'flex', gap: '8px', alignItems: 'center'}, [
        text('Jump to'),
        ...rows.map((_, index) => button(String(index), () => onStepClick(index), index === activeStep ? 'primary' : 'secondary')),
      ]),
      text('Advancing one step animates the fill. Jumping further ahead, and every move backwards, lands at once.', 'body'),
    ]),
    box({display: 'flex', gap: '48px', flexWrap: 'wrap'}, positions.map(indicatorPosition => {
      const options = {activeStep, onStepClick, indicatorPosition};
      return box({display: 'flex', flexDirection: 'column', gap: '24px'}, [
        box({width: '460px'}, [text(indicatorPosition + ', horizontal'),
          stepper(rows, {...options, orientation: 'horizontal', 'data-testid': 'h-' + indicatorPosition}, true)]),
        box({width: '460px'}, [text(indicatorPosition + ', vertical (step 3 has content)'),
          stepper(withContent, {...options, ...vertical, 'data-testid': 'v-' + indicatorPosition}, true)]),
      ]);
    })),
  ]);
}, 0);

const checkout = ['Cart', 'Shipping', 'Delivery', 'Payment'];
const narrowCollapse = titled('NarrowCollapse', 'Narrow — Collapsed Track', () => {
  const a = ref(1);
  const b = ref(1);
  const c = ref(1);
  const setA = (index: number) => { a.value = index; };
  const setB = (index: number) => { b.value = index; };
  const label = 'Checkout';
  const descriptions = ['Review your items', 'Where it goes', 'How fast', 'How you pay'];
  return () => {
    const primary = {activeStep: a.value, onStepClick: setA, label};
    return box({display: 'grid', gap: '40px'}, [
      max(560, [text('560px — four steps still fit'), stepper(checkout, primary)]),
      max(320, [text('320px — separated, navigable'), stepper(checkout, primary)]),
      max(320, [text('320px — custom 64px threshold stays expanded'), stepper(checkout, {
        ...primary, horizontalOptions: {minimumStepWidth: 64, collapsedVariant: 'withLabelAndControls'},
      })]),
      max(320, [text('320px — on-track keeps nodes on the rail'),
        stepper(numbered(checkout), {activeStep: b.value, onStepClick: setB, label, ...onTrack})]),
      max(320, [
        text('320px — no onStepClick, so no controls'), stepper(checkout, {activeStep: c.value, label}),
        box({marginTop: '12px', display: 'flex', gap: '8px'}, [
          button('Back', () => { c.value = Math.max(0, c.value - 1); }, 'secondary'),
          button('Continue', () => { c.value = Math.min(3, c.value + 1); }),
        ]),
      ]),
      max(320, [text('320px — a description rides along with the current step'),
        stepper(checkout.map((label, index) => ({label, description: descriptions[index]})), primary)]),
    ]);
  };
});

const narrowCollapsedVariants = controlled('NarrowCollapsedVariants', 'Narrow — Collapsed Variants', (activeStep, onStepClick) => {
  const variants = [
    ['withLabelAndControls', 'withLabelAndControls — label and controls'],
    ['withLabel', 'withLabel — label only'],
    ['hiddenLabel', 'hiddenLabel — bare track'],
  ] as const;
  return box({display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 320px))', alignItems: 'start', gap: '40px'},
    variants.map(([collapsedVariant, label]) => box({width: '100%', maxWidth: '320px'}, [
      text(label), stepper(checkout, {activeStep, onStepClick, label: 'Checkout',
        horizontalOptions: {minimumStepWidth: 112, collapsedVariant}}),
    ])),
  );
}, 1);

const fragmentGroupedSteps = titled('FragmentGroupedSteps', 'Fragment-Grouped Steps', () => () => {
  const rows = numbered(['Cart', 'Shipping', 'Payment', 'Review']);
  const opts = {activeStep: 2, ...onTrack};
  return box({display: 'grid', gap: '40px', maxWidth: '700px'}, [
    box({}, [text('Steps passed directly'), stepper(rows, opts)]),
    box({}, [text('Same steps grouped in a fragment'), stepper(rows, opts, true)]),
    box({}, [text('Fragment-grouped, vertical'), stepper(rows, {...opts, ...vertical}, true)]),
  ]);
});

const compactOnTrackDisabledRepro = titled('CompactOnTrackDisabledRepro', 'Repro — Compact On-Track Disabled Step',
  () => () => box({display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '600px'}, [
    {width: 240, label: 'Compact (width 240px, minStepWidth 160px)'},
    {width: 520, label: 'Expanded (width 520px)'},
  ].map(({width, label}) => box({}, [
    text(label),
    box({width: width + 'px', border: '1px dashed #444', padding: '8px'}, [
      stepper(['Shipping', {label: 'Delivery', isDisabled: true}, 'Payment'], {
        activeStep: 0, label: 'Checkout', ...onTrack, onStepClick: () => {},
        horizontalOptions: {minimumStepWidth: 160, collapsedVariant: 'withLabelAndControls'},
      }),
    ]),
  ]))),
);

export default [
  defaultStory, defaultHorizontal, numberedVertical, numberedHorizontal, statusVertical, statusAllStates,
  minimalVertical, minimalHorizontal, indicatorComparison, withContentSlot, contentSlotAlignment, densityComparison,
  twoSteps, manySteps, disabledSteps, optionalSteps, longLabels, onTrackVertical, onTrackGapInLayer,
  onTrackHorizontal, onTrackVerticalDescriptions, onTrackHorizontalDescriptions, onTrackComparison, onTrackStatus,
  onTrackHorizontalManySteps, endContent, customXStyle, stepAdvance, narrowCollapse, narrowCollapsedVariants,
  fragmentGroupedSteps, compactOnTrackDisabledRepro,
] satisfies readonly Fixture[];
