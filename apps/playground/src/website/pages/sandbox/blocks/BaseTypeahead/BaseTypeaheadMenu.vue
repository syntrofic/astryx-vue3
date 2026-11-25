<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, computed, defineComponent, h, nextTick, ref} from 'vue';
import {BaseTypeahead, Button, HStack, Icon, RadioList, RadioListItem, Text, VStack, createStaticSource, type BaseTypeaheadHandle, type BaseTypeaheadMenu, type SearchableItem} from '@syntrofic/core';

import { FunnelIcon } from './blockIcons';
type Field = SearchableItem & {
    values: string[];
};
const fields: Field[] = [
    { id: 'status', label: 'Status', values: ['Open', 'In review', 'Closed'] },
    { id: 'priority', label: 'Priority', values: ['High', 'Medium', 'Low'] },
    { id: 'owner', label: 'Owner', values: ['Me', 'My team', 'Anyone'] },
];
const source = createStaticSource<Field>(fields);
type Filter = {
    field: Field;
    value: string;
};
const styles = {
    root: {
        width: '100%',
        maxWidth: "420px",
    },
    // The ring follows the field's own input; the menu's dialog renders inside
    // this box and holds inputs of its own.
    field: {
        backgroundColor: "var(--color-background-surface)",
        borderColor: "var(--color-border)",
        borderRadius: "var(--radius-element)",
        borderStyle: 'solid',
        borderWidth: "var(--border-width)",
        paddingBlock: "var(--spacing-1-5)",
        paddingInline: "var(--spacing-2)",
        outlineOffset: "var(--focus-outline-offset)",
        outlineStyle: 'solid',
    },
    menuNote: {
        paddingBlock: "var(--spacing-1)",
        paddingInline: "var(--spacing-3)",
    },
    editor: {
        padding: "var(--spacing-3)",
        minWidth: "260px",
    },
} as const;
/**
 * A filter field built on BaseTypeahead's `menu`. Typing lists the fields
 * with a heading and a key hint around the list. Picking a field switches the
 * same menu to a dialog that edits its value; a filter's button reopens that
 * dialog, and Escape returns focus to the button.
 */
export default defineComponent({
  name: "BaseTypeaheadMenu",
  setup() {
    const fieldRef = ref<HTMLElement | null>(null);
    const typeahead = ref<BaseTypeaheadHandle | null>(null);
    const filters = ref<Filter[]>([]);
    const setFilters = (next: Filter[]) => { filters.value = next; };
    const editing = ref<Filter | null>(null);
    const setEditing = (next: Filter | null) => { editing.value = next; };
    const draft = ref('');
    const setDraft = (next: typeof draft.value) => { draft.value = next; };
    const edit = (filter: Filter) => {
        setEditing(filter);
        setDraft(filter.value);
        // A listbox selection must keep its surface open synchronously.
        typeahead.value?.open();
        void nextTick(() => {
            if (editing.value?.field.id === filter.field.id && !typeahead.value?.isOpen?.()) typeahead.value?.open();
        });
    };
    const menu = computed<BaseTypeaheadMenu>(() => {
      const active = editing.value;
      return active == null
        ? {
            role: 'listbox',
            render: ({ listbox, query }) => (h(Fragment, null, [
                h(Text, { type: "supporting", color: "secondary", style: styles.menuNote }, { default: () => [query === '' ? 'Filter by' : `Fields matching “${query}”`] }),
                listbox,
                h(Text, { type: "supporting", color: "secondary", style: styles.menuNote }, { default: () => ["Arrow keys move, Enter picks"] })
            ])),
        }
        : {
            role: 'dialog',
            label: `${active.field.label} filter`,
            render: ({ close }) => (h(VStack, { gap: 3, style: styles.editor }, { default: () => [
                    h(RadioList, { label: active.field.label, value: draft.value, onChange: setDraft }, { default: () => [active.field.values.map(value => (h(RadioListItem, { key: value, label: value, value: value })))] }),
                    h(HStack, { gap: 2, hAlign: "end" }, { default: () => [
                            h(Button, { label: "Cancel", variant: "secondary", onClick: close }),
                            h(Button, { label: "Apply", variant: "primary", onClick: () => {
                                    const next: Filter = { field: active.field, value: draft.value };
                                    setFilters([
                                        ...filters.value.filter(f => f.field.id !== next.field.id),
                                        next,
                                    ]);
                                    close();
                                } })
                        ] })
                ] })),
        };
    });
    return () => (h(VStack, { gap: 3, style: styles.root }, { default: () => [
            h(HStack, {
                ref: (instance: unknown) => { fieldRef.value = (instance as {
                    el?: HTMLElement;
                } | null)?.el ?? null; },
                gap: 2,
                vAlign: "center",
                class: "block-typeahead-dialog-field",
                style: styles.field
            }, { default: () => [
                    h(Icon, { icon: FunnelIcon, size: "sm", color: "secondary" }),
                    h(BaseTypeahead, {
                        "aria-label": "Add a filter",
                        searchSource: source,
                        value: null,
                        onChange: (field: Field | null) => {
                            if (field != null) {
                                // A field that already has a filter opens on its applied value.
                                edit(filters.value.find(filter => filter.field.id === field.id) ?? {
                                    field,
                                    value: field.values[0],
                                });
                            }
                        },
                        onOpenChange: (isOpen: boolean) => {
                            if (!isOpen) {
                                setEditing(null);
                            }
                        },
                        ref: typeahead,
                        menu: menu.value,
                        menuAnchor: fieldRef.value,
                        placeholder: "Add a filter\u2026",
                        hasEntriesOnFocus: true,
                        debounceMs: 0
                    })
                ] }),
            h(HStack, { gap: 2, wrap: "wrap" }, { default: () => [filters.value.length === 0 ? (h(Text, { type: "supporting", color: "secondary" }, { default: () => ["No filters"] })) : (filters.value.map(filter => (h(Button, {
                        key: filter.field.id,
                        label: `${filter.field.label}: ${filter.value}`,
                        variant: "secondary",
                        size: "sm",
                        onClick: () => edit(filter)
                    }))))] })
        ] }));
  },
});
</script>
<style>
.block-typeahead-dialog-field {
  outline-color: transparent;
  outline-width: 0;
}

.block-typeahead-dialog-field:has(> input:focus-visible) {
  outline-color: var(--focus-outline-color);
  outline-width: var(--focus-outline-width);
}
</style>
