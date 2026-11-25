// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, Fragment, h, onBeforeUnmount, ref} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Dialog} from '@syntrofic/core/Dialog';
import {Drawer} from '@syntrofic/core/Drawer';
import {useToast} from '@syntrofic/core/Toast';
import type {Fixture} from './storyCatalog';
import {button, stack, story, useManagedToast, viewport} from './toastStoryHelpers';

const DialogToastContent = defineComponent({
  emits: ['close'],
  setup(_props, {emit}) {
    const toast = useToast();
    return () => stack(() => [
      h('p', 'Toasts fired here render inside the dialog, above its overlay.'),
      stack(() => [
        button('Close', () => emit('close'), 'secondary'),
        button('Show toast', () => toast({body: 'Toast from inside the dialog!'})),
        button('Error toast', () => toast({body: 'Something went wrong.', type: 'error'}), 'destructive'),
      ], 2, true, true),
    ], 3);
  },
});

const SaveToast = defineComponent({
  emits: ['saved'],
  setup(_props, {emit}) {
    const toast = useToast();
    let pending: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(pending));
    function save() {
      toast({body: 'Saving the item.'});
      clearTimeout(pending);
      pending = setTimeout(() => emit('saved'), 300);
    }
    return () => stack(() => [
      h('p', 'Save shows a toast, then closes this dialog when the save is done.'),
      button('Save', save),
    ], 3);
  },
});

function dialogStory(name: string, mode: 'local' | 'app' | 'save') {
  return story(name, () => {
    const open = ref(false);
    function close() { open.value = false; }
    const dialog = () => stack(() => [
      button('Open dialog', () => { open.value = true; }),
      h(Dialog, {
        isOpen: open.value, onOpenChange: close,
        'aria-label': mode === 'local' ? undefined : 'Edit item',
      }, {default: () => {
        if (mode === 'save') return h(SaveToast, {onSaved: close});
        const content = () => h(DialogToastContent, {onClose: close});
        return mode === 'local' ? viewport(content, {isTopLayer: false}) : content();
      }}),
    ]);
    return mode === 'local' ? dialog : () => viewport(dialog);
  });
}

const SheetToastContent = defineComponent({
  props: {openLabel: {type: String, required: true}},
  setup(props) {
    const open = ref(false);
    const status = ref('The item is in your inbox.');
    const toast = useToast();

    function archive() {
      status.value = 'The item is archived.';
      toast({
        body: 'Item archived',
        isAutoHide: false,
        endContent: button('Undo', () => { status.value = 'The item is back in your inbox.'; }, 'secondary', 'sm'),
      });
    }

    return () => h(Fragment, [
      button(props.openLabel, () => { open.value = true; }),
      h(BottomSheet, {
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        label: 'Item actions',
      }, {default: () => stack(() => [h('p', status.value), button('Archive', archive)], 3)}),
    ]);
  },
});

const CandidateDrawer = defineComponent({
  setup() {
    const open = ref(false);
    const status = ref('The candidate is in Screening.');
    const {toast} = useManagedToast();
    function move() {
      status.value = 'The candidate is in Interview.';
      toast({
        body: 'Moved to Interview',
        isAutoHide: false,
        endContent: button('Undo', () => { status.value = 'The candidate is back in Screening.'; }, 'secondary', 'sm'),
      });
    }
    return () => h(Fragment, [
      button('Open candidate', () => { open.value = true; }),
      h(Drawer, {label: 'Candidate', isOpen: open.value, onOpenChange: (next: boolean) => { open.value = next; }}, {
        default: () => stack(() => [h('p', status.value), button('Move to Interview', move)], 3),
      }),
    ]);
  },
});

const FilterDrawer = defineComponent({
  setup() {
    const open = ref(false);
    const status = ref('The filters are saved.');
    const {toast} = useManagedToast();
    function save() {
      toast({
        body: 'Filters saved', isAutoHide: false,
        endContent: button('Undo', () => { status.value = 'The save is undone.'; }, 'secondary', 'sm'),
      });
    }
    return () => h(Fragment, [
      stack(() => [
        h('p', status.value), button('Save filters', save), button('Open filters', () => { open.value = true; }),
      ]),
      h(Drawer, {
        label: 'Filters', isOpen: open.value, hasScrim: false,
        onOpenChange: (next: boolean) => { open.value = next; },
      }, {default: () => h('p', 'Filter options')}),
    ]);
  },
});

export const overlayStories: readonly Fixture[] = [
  dialogStory('ToastOverDialog', 'local'),
  dialogStory('AppToastOverDialog', 'app'),
  dialogStory('AppToastOverDialogClosedAfterSave', 'save'),
  story('AppToastOverBottomSheet', () => {
    const open = ref(false);
    return () => viewport(() => stack(() => [
      h(SheetToastContent, {openLabel: 'Open sheet'}),
      button('Open dialog', () => { open.value = true; }),
      h(Dialog, {
        isOpen: open.value,
        onOpenChange: (next: boolean) => { open.value = next; },
        'aria-label': 'Edit item',
      }, {default: () => h(SheetToastContent, {openLabel: 'Open sheet from the dialog'})}),
    ]), {position: 'topEnd'});
  }),
  story('AppToastOverDrawer', () => () => viewport(() => h(CandidateDrawer))),
  story('AppToastOverNonModalDrawer', () => () => viewport(() => h(FilterDrawer))),
];
