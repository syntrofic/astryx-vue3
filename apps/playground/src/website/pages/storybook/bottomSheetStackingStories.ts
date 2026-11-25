// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Dialog} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {Section} from '@syntrofic/core/Section';
import {TextInput} from '@syntrofic/core/TextInput';
import {useToast} from '@syntrofic/core/Toast';
import {useAnnounce} from '@syntrofic/core/composables';
import {actions, body, button, heading, panel, radio, row, sheetSteps, sheetStory, stack, supporting, textLabel} from './sheetStorySupport';
import type {Fixture} from './storyCatalog';

const secondary = {variant: 'secondary'} as const;
const ghost = {variant: 'ghost'} as const;
const small = {variant: 'secondary', size: 'sm'} as const;
const divider = () => h(Divider);

function stacking(name: string, title: string, setup: () => () => VNodeChild) {
  return sheetStory(name, setup, {title, padding: 16});
}

function visibility(initial = false) {
  const open = ref(initial);
  const set = (value: boolean) => { open.value = value; };
  return {
    open, set, show: () => set(true), hide: () => set(false),
    props: () => ({isOpen: open.value, onOpenChange: set}),
  };
}

const AnnounceButton = defineComponent({
  name: 'SheetStoryAnnounceButton',
  props: {label: {type: String, required: true}, message: {type: String, required: true}},
  setup(props) {
    const announce = useAnnounce();
    return () => button(props.label, () => announce(props.message), {variant: 'ghost', size: 'sm'});
  },
});

const orders = [
  {id: '1042', title: 'Trail runners', status: 'Shipped'},
  {id: '1043', title: 'Rain shell', status: 'Processing'},
  {id: '1044', title: 'Wool socks ×3', status: 'Delivered'},
];
function orderStory(name: string, title: string, deepLink = false) {
  return stacking(name, title, () => {
    const list = visibility(deepLink);
    const editor = visibility(deepLink);
    const orderId = ref<string | null>(deepLink ? orders[0].id : null);
    const note = ref('Leave at the side door');
    const back = () => { orderId.value = null; };
    const closeAll = () => { list.hide(); back(); editor.hide(); };
    return () => {
      const order = orders.find(entry => entry.id === orderId.value);
      return stack([
        heading('Orders', 2),
        supporting('A drill-in: the list opens an order, the order opens an editor. Three sibling sheets, each with its own state; a sheet opened over another stacks on top of it. Back pops one; Close all closes every sheet in one update.'),
        button(deepLink ? 'Open order 1042 editor' : 'Open orders', () => {
          list.show();
          if (deepLink) { orderId.value = orders[0].id; editor.show(); }
        }),
        panel({...list.props(), label: 'Orders', 'data-testid': 'orders-list'}, () => [
          heading('Your orders'), divider(),
          ...orders.map(entry => row([
            stack([textLabel(`#${entry.id}`), supporting(`${entry.title} · ${entry.status}`)], 0.5),
            button('View', () => { orderId.value = entry.id; }, small),
          ], undefined, 'center')),
          actions(h(AnnounceButton, {label: 'Announce from Orders', message: 'Orders refreshed'}),
            button('Close all', closeAll, ghost), button('Done', list.hide, secondary)),
        ]),
        panel({isOpen: order != null, onOpenChange: value => { if (!value) back(); },
          label: order ? `Order ${order.id}` : 'Order', 'data-testid': 'orders-detail'}, () => [
          heading(`Order #${order?.id ?? ''}`), supporting(`${order?.title ?? ''} · ${order?.status ?? ''}`), divider(),
          body(`Delivery note: ${note.value}`),
          actions(h(AnnounceButton, {label: 'Announce from order', message: 'Order details loaded'}),
            button('Close all', closeAll, ghost), button('Back', back, secondary), button('Edit note', editor.show)),
        ]),
        panel({...editor.props(), label: 'Edit delivery note', purpose: 'form', 'data-testid': 'orders-edit'}, () => [
          heading('Edit delivery note'),
          h(TextInput, {label: 'Delivery note', value: note.value, hasAutoFocus: true,
            onChange: (value: string) => { note.value = value; }}),
          actions(button('Close all', closeAll, ghost), button('Back', editor.hide, secondary), button('Save', editor.hide)),
        ]),
      ]);
    };
  });
}

const places = [
  {id: 'lisbon', name: 'Lisbon', note: 'Tram 28 at dawn'},
  {id: 'kyoto', name: 'Kyoto', note: 'Philosopher’s Path'},
  {id: 'oaxaca', name: 'Oaxaca', note: 'Mercado 20 de Noviembre'},
];
const PlaceRow = defineComponent({
  name: 'SheetStoryPlaceRow',
  props: {id: {type: String, required: true}, name: {type: String, required: true}, note: {type: String, required: true}},
  setup(props) {
    const detail = visibility();
    return () => [
      row([textLabel(props.name), button('Details', detail.show, small)], undefined, 'center'),
      panel({...detail.props(), label: props.name, 'data-testid': `place-${props.id}`}, () => [
        heading(props.name), supporting(props.note), actions(button('Done', detail.hide)),
      ]),
    ];
  },
});

function tabBar() {
  return h('nav', {'aria-label': 'Tabs', style: {
    position: 'fixed', insetInline: 0, bottom: 0, zIndex: 10, padding: '12px',
    background: 'var(--color-background-secondary, #eee)', display: 'flex', justifyContent: 'space-around',
  }}, ['Home', 'Search', 'Profile'].map(label => h('button', {key: label, type: 'button'}, label)));
}

interface Folder {name: string; children: Folder[]}
const root: Folder = {name: 'Home', children: [
  {name: 'Photos', children: [{name: 'Trips', children: [{name: 'Alps', children: []}]}, {name: 'Family', children: []}]},
  {name: 'Documents', children: [{name: 'Taxes', children: [{name: '2025', children: []}]}]},
  {name: 'Music', children: []},
]};
const originalContacts = ['Ada Lovelace', 'Grace Hopper', 'Katherine Johnson'];

const stories: readonly Fixture[] = [
  orderStory('OrdersDrillIn', 'Orders drill-in (siblings, Back, Close all)'),
  orderStory('DeepLinkDepthThree', 'Deep link at depth 3', true),
  stacking('FiltersSwitcherBase', 'Step flow at the base with a Help sheet', () => {
    const flow = sheetSteps<'categories' | 'options'>();
    const help = visibility();
    const category = ref('shoes');
    const sort = ref('newest');
    return () => stack([
      heading('Filters', 2),
      supporting('The base is a two-step flow: one state value names the open step, and Next and Back replace one step with the other in place. Help is a standalone sheet that opens over either step; the step recedes.'),
      button('Open filters', () => flow.set('categories')),
      panel({...flow.props('categories'), label: 'Categories', 'data-testid': 'filters-categories'}, () => [
        heading('Category'), radio('Category', category.value, value => { category.value = value; },
          [['shoes', 'Shoes'], ['jackets', 'Jackets'], ['accessories', 'Accessories']]),
        actions(button('Help', help.show, ghost), button('Next', () => flow.set('options'))),
      ]),
      panel({...flow.props('options'), label: 'Options', 'data-testid': 'filters-options'}, () => [
        heading('Sort'), radio('Sort', sort.value, value => { sort.value = value; },
          [['newest', 'Newest'], ['price', 'Price: low to high'], ['rating', 'Top rated']]),
        actions(button('Help', help.show, ghost), button('Back', () => flow.set('categories'), secondary),
          button('Apply', () => flow.set(null))),
      ]),
      panel({...help.props(), label: 'Help', 'data-testid': 'filters-help'}, () => [
        heading('About filters'), body('Pick a category first, then how to sort the results. Your choices are kept until you apply or close the filters.'),
        actions(button('Got it', help.hide)),
      ]),
    ]);
  }),
  stacking('ContactsSwitcherTop', 'Step flow on top (edit → saved)', () => {
    const list = visibility();
    const flow = sheetSteps<'edit' | 'saved'>();
    const index = ref(0);
    const names = ref([...originalContacts]);
    const draft = ref('');
    function edit(next: number) {
      index.value = next;
      draft.value = names.value[next];
      flow.set('edit');
    }
    function save() {
      names.value[index.value] = draft.value;
      flow.set('saved');
    }
    return () => stack([
      heading('Contacts', 2),
      supporting('The top level is a two-step flow of standalone sheets: Save replaces the editor with a confirmation in place (one level up the stack; the list beneath stays covered), and Back returns to the list.'),
      button('Open contacts', list.show),
      panel({...list.props(), label: 'Contacts', 'data-testid': 'contacts-list'}, () => [
        heading('Contacts'), divider(),
        ...names.value.map((name, index) => row([body(name), button('Edit', () => edit(index), small)], undefined, 'center')),
        actions(button('Done', list.hide, secondary)),
      ]),
      panel({...flow.props('edit'), label: 'Edit contact', purpose: 'form', 'data-testid': 'contacts-edit'}, () => [
        heading('Edit contact'),
        h(TextInput, {label: 'Name', value: draft.value, hasAutoFocus: true,
          onChange: (value: string) => { draft.value = value; }}),
        actions(button('Cancel', () => flow.set(null), secondary), button('Save', save)),
      ]),
      panel({...flow.props('saved'), label: 'Saved', 'data-testid': 'contacts-saved'}, () => [
        heading('Saved'), body(`${draft.value} was updated.`), actions(button('Back', () => flow.set(null))),
      ]),
    ]);
  }),
  stacking('RowOwnedDetail', 'Row-owned detail sheet (nested in content)', () => {
    const list = visibility();
    return () => stack([
      heading('Places', 2),
      supporting("Each row renders its own detail sheet right next to the row, inside the list sheet's content. It stacks above the list, leaves with it when the list is closed from code, and comes back with it while still open."),
      button('Open places', list.show),
      panel({...list.props(), label: 'Places', 'data-testid': 'places-list'}, () => [
        heading('Places'), divider(), ...places.map(place => h(PlaceRow, {key: place.id, ...place})),
        actions(button('Done', list.hide, secondary)),
      ]),
    ]);
  }),
  stacking('OutOfTreeOrder', 'Opening out of tree order (open order wins)', () => {
    const shipping = visibility();
    const payment = visibility();
    return () => stack([
      heading('Checkout', 2),
      supporting('Shipping is written first in the markup, Payment second. Open Payment first and then Shipping from inside it: Shipping ends up on top. Order is open order, not the order the sheets are written in.'),
      button('Open payment', payment.show),
      panel({...shipping.props(), label: 'Shipping', 'data-testid': 'shipping'}, () => [
        heading('Shipping'), body('Written first, opened second: this sheet is on top.'),
        actions(button('Done', shipping.hide)),
      ]),
      panel({...payment.props(), label: 'Payment', 'data-testid': 'payment'}, () => [
        heading('Payment'), body('Written second, opened first: this sheet recedes when Shipping opens over it.'),
        actions(button('Done', payment.hide, secondary), button('Change shipping', shipping.show)),
      ]),
    ]);
  }),
  stacking('NonModalOutsideModal', 'A no-scrim sheet opened from a modal sheet, declared outside it', () => {
    const settings = visibility();
    const hint = visibility();
    return () => stack([
      heading('Hints', 2),
      supporting("Open settings, then Show hint: the hint sheet is declared outside the modal sheet, so it stays beneath it while the modal is open and enters the top layer — above the page's fixed tab bar — once the modal closes. Swap to hint, inside settings, closes settings and opens the hint in one update."),
      button('Open settings', settings.show), tabBar(),
      panel({...settings.props(), label: 'Settings'}, () => [
        heading('Settings'),
        actions(button('Show hint', hint.show, secondary),
          button('Swap to hint', () => { settings.hide(); hint.show(); }, secondary), button('Done', settings.hide)),
      ]),
      panel({...hint.props(), hasScrim: false, label: 'Hint'}, () => [
        heading('Hint'), actions(button('Got it', hint.hide)),
      ]),
    ]);
  }),
  stacking('DialogInterop', 'Dialog over a sheet, sheet over the Dialog', () => {
    const photo = visibility();
    const confirm = visibility();
    const note = visibility();
    const toast = useToast();
    return () => stack([
      heading('Photo', 2),
      supporting('Remove opens a Core Dialog over the sheet: the sheet does not recede, because only sheets count. Why? opens a sheet from inside the Dialog: it paints above the Dialog, and the first sheet recedes beneath both.'),
      button('Open photo', photo.show),
      panel({...photo.props(), label: 'Photo', 'data-testid': 'photo'}, () => [
        heading('Alps, 2025'), supporting('Taken on the way up to the hut.'),
        actions(button('Remove', confirm.show, secondary), button('Done', photo.hide)),
        h(Dialog, {...confirm.props(), 'aria-label': 'Remove photo?', 'data-testid': 'confirm-dialog'}, {default: () => [
          stack([
            heading('Remove this photo?'),
            actions(button('Toast from dialog', () => toast({body: 'Toast from the dialog', isAutoHide: false}), ghost),
              button('Why?', note.show, secondary), button('Keep', confirm.hide)),
          ]),
          panel({...note.props(), label: 'About removing', 'data-testid': 'dialog-sheet'}, () => [
            body('Removing a photo only hides it from this album.'), actions(button('Got it', note.hide)),
          ], 2),
        ]}),
      ]),
    ]);
  }),
  stacking('NonModalUnderUnmountingDialog', 'A no-scrim sheet beneath a Dialog that unmounts while open', () => {
    const editor = visibility();
    const hint = visibility();
    return () => stack([
      heading('Editor', 2),
      supporting('Edit opens a Dialog. Inside it, Show hint opens a no-scrim sheet that is declared outside the Dialog, so it stays beneath it; Discard removes the open Dialog from the page without closing it. The hint then rises above the tab bar on its own.'),
      button('Edit', editor.show), tabBar(),
      editor.open.value ? h(Dialog, {isOpen: true, onOpenChange: () => {}, 'aria-label': 'Edit caption'}, {
        default: () => h(Section, {padding: 4}, {default: () => stack([
          body('The caption editor.'),
          row([button('Show hint', hint.show, secondary), button('Discard', editor.hide, secondary)]),
          button('Save', editor.hide),
        ])}),
      }) : null,
      panel({...hint.props(), hasScrim: false, label: 'Hint'}, () => [
        body('Captions under 125 characters read best.'), button('Got it', hint.hide),
      ]),
    ]);
  }),
  stacking('FileBrowserUnknownDepth', 'File browser (unknown depth)', () => {
    const path = ref<Folder[]>([root]);
    const depth = ref(0);
    function openChild(level: number, child: Folder) {
      path.value = [...path.value.slice(0, level + 1), child];
      depth.value = level + 2;
    }
    return () => stack([
      heading('Files', 2),
      supporting('One mapped BottomSheet per visited folder; the depth is whatever the person browses to. Sheets deeper than two steps back share the second recede step.'),
      button('Browse files', () => { depth.value = 1; }),
      ...path.value.map((folder, level) => panel({
        key: `${level}:${folder.name}`, isOpen: level < depth.value,
        onOpenChange: value => { if (!value) depth.value = level; },
        label: folder.name, 'data-testid': `folder-${level}`,
      }, () => [
        heading(folder.name), supporting(path.value.slice(0, level + 1).map(entry => entry.name).join(' / ')), divider(),
        ...(folder.children.length === 0
          ? [body('This folder is empty.')]
          : folder.children.map(child => row([body(child.name), button('Open', () => openChild(level, child), small)], undefined, 'center'))),
        actions(button('Close all', () => { depth.value = 0; }, ghost),
          button(level === 0 ? 'Done' : 'Back', () => { depth.value = level; }, secondary)),
      ])),
    ]);
  }),
];

export default stories;
