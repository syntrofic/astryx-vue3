<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {Fragment, computed, defineComponent, h, ref} from 'vue';
import {Button, CheckboxList, CheckboxListItem, EmptyState, HStack, Heading, Icon, Link, OverflowList, Popover, Section, Selector, Stack, StackItem, Table, Text, TextInput, Toolbar, VStack, proportional, type OverflowItem, type SelectorOptionData, type TableColumn} from '@syntrofic/core';

import {pixel} from '@syntrofic/core/Table';
import { ColumnSettingsIcon, SearchIcon } from './blockIcons';
interface Job extends Record<string, unknown> {
    id: string;
    job: string;
    customer: string;
    status: string;
    priority: string;
}
const JOBS: Job[] = [
    {
        id: 'SJ-2136',
        job: 'VAV zones not cooling',
        customer: 'Northgate Dental',
        status: 'In progress',
        priority: 'High',
    },
    {
        id: 'SJ-2135',
        job: 'Exhaust fan noise',
        customer: 'Riverside Club',
        status: 'On hold',
        priority: 'Normal',
    },
    {
        id: 'SJ-2134',
        job: 'Humidifier board fault',
        customer: 'Summit Medical',
        status: 'Overdue',
        priority: 'High',
    },
    {
        id: 'SJ-2133',
        job: 'Economizer stuck shut',
        customer: 'Northgate Dental',
        status: 'Scheduled',
        priority: 'Normal',
    },
    {
        id: 'SJ-2101',
        job: 'Contactor replacement',
        customer: 'Harborview Hotel',
        status: 'Completed',
        priority: 'Low',
    },
];
// One entry per filterable field. The closed trigger reads as the bare field
// name unset, and renderValue expands a set one to the whole clause, so each
// Selector doubles as its own filter chip.
const FIELDS = [
    {
        key: 'status',
        label: 'Status',
        options: ['Scheduled', 'In progress', 'On hold', 'Overdue', 'Completed'],
    },
    { key: 'priority', label: 'Priority', options: ['High', 'Normal', 'Low'] },
    {
        key: 'customer',
        label: 'Customer',
        options: [
            'Northgate Dental',
            'Riverside Club',
            'Summit Medical',
            'Harborview Hotel',
        ],
    },
];
const COLUMNS: TableColumn<Job>[] = [
    { key: 'job', header: 'Job', width: proportional(2) },
    { key: 'customer', header: 'Customer', width: proportional(2) },
    { key: 'status', header: 'Status', width: pixel(110) },
    { key: 'priority', header: 'Priority', width: pixel(90) },
];
/**
 * Width held back inside the clause slot for the readout that sits in it.
 *
 * The readout lives in the slot the overflow list measures, so without this
 * the list would count its width as room for another clause and push it off
 * the end. The slot pays for it as padding — the one part of the box the
 * measurement already subtracts — and the readout takes it back with a
 * matching negative margin, so it draws over the reserve and still lands
 * against the last clause rather than at the row's far edge.
 */
const READOUT_RESERVE = 116;
const styles = {
    toolbarRow: {
        // Grow so the row spans the toolbar: the clause slot inside it can only
        // measure the width it is actually given.
        flexGrow: 1,
        minWidth: "0px",
    },
    // Containment, not just a min-width reset: the reset lets flex squeeze this
    // slot, but the toolbar's own slot still floors at the width this one
    // reports it needs — the clauses at full length. Containment makes that
    // report independent of the clauses, so the row settles inside the toolbar
    // and the list finally reads a width that narrows. The popover it opens is
    // portalled, so nothing the reader needs is inside the clip.
    clauseSlot: {
        display: 'flex',
        alignItems: 'center',
        minWidth: "0px",
        overflow: 'hidden',
        containerType: 'inline-size',
        // The held-back width, as padding (see READOUT_RESERVE).
        paddingInlineEnd: `${READOUT_RESERVE}px`,
    },
    // Fixed: the field is the row's anchor, so it keeps one width in every
    // state. It still gives before the readout does, but only once the clauses
    // have folded away and there is nothing else left to take.
    searchSlot: {
        flexShrink: 1,
        minWidth: "120px",
        width: "120px",
    },
    // The fill a control switches to once it carries a value, so a set clause is
    // legible as engaged at a glance rather than only by reading it. This is the
    // token ToggleButton paints for its own pressed state, so a set selector and
    // a pressed control land on the same value over the same backdrop instead of
    // two neighbouring shades of engaged.
    filterFill: {
        backgroundColor: "var(--color-overlay-pressed)",
    },
    // A ghost Button has no chrome at all, so the border is what puts the count
    // in the same family as the unset selectors it stands in for. Left unfilled
    // deliberately: the fill means "this control carries a value", and the count
    // carries none of its own — it stands in for clauses that may or may not be
    // set.
    overflowChip: {
        borderWidth: "var(--border-width)",
        borderStyle: 'solid',
        borderColor: "var(--color-border-emphasized)",
        borderRadius: "var(--radius-element)",
        backgroundColor: "var(--color-background-surface)",
    },
    // Shrink-wrapped to the clauses actually on the row. As a flex item the
    // list's basis is its unfolded content, which is wider than the slot, so it
    // would otherwise settle at the slot's full width and strand the readout at
    // the far edge with a gap where the folded clauses used to be. The list
    // measures the slot, not itself, so sizing it to its visible children costs
    // the fold nothing.
    clauseList: {
        flexGrow: 0,
        flexShrink: 0,
        width: 'max-content',
        maxWidth: '100%',
    },
    // Takes back the width the slot held back for it, so the readout draws over
    // the reserve and lands against the last clause. The gap to that clause is a
    // margin rather than the row's `gap`, because a gap would fall on the
    // measured side of the reserve and cost the clauses those pixels.
    readout: {
        flexShrink: 0,
        whiteSpace: 'nowrap',
        marginInlineStart: "8px",
        marginInlineEnd: `${-READOUT_RESERVE}px`,
    },
    viewPanel: {
        width: "320px",
    },
} as const;
export default defineComponent({
  name: "ToolbarTableFilter",
  setup() {
    const search = ref('');
    const setSearch = (value: typeof search.value) => { search.value = value; };
    const clauses = ref<Record<string, string | null>>({});
    const setClauses = (value: Record<string, string | null>) => { clauses.value = value; };
    const columnKeys = ref(COLUMNS.map(c => c.key));
    const setColumnKeys = (value: typeof columnKeys.value) => { columnKeys.value = value; };
    const clearAll = () => {
        setSearch('');
        setClauses({});
    };
    // Search and every clause narrow one pass, so the table answers the whole
    // bar rather than whichever control moved last.
    const results = computed(() => {
        const query = search.value.trim().toLowerCase();
        return JOBS.filter(row => (query === '' ||
            `${row.job} ${row.customer}`.toLowerCase().includes(query)) &&
            FIELDS.every(field => clauses.value[field.key] == null || row[field.key] === clauses.value[field.key]));
    });
    // One flat array rather than inline JSX: OverflowList hands its renderer the
    // indices of the clauses it had to hide, so the row and the folded panel have
    // to read from the same list for those indices to mean anything.
    return () => {
    const hasFilters = search.value !== '' || Object.values(clauses.value).some(value => value != null);
    const clauseControls = FIELDS.map(field => (h(Selector, {
        key: field.key,
        label: `${field.label} filter`,
        isLabelHidden: true,
        placeholder: field.label,
        size: "sm",
        hasClear: true,
        options: field.options,
        value: clauses.value[field.key] ?? null,
        controlStyle: clauses.value[field.key] != null ? styles.filterFill : undefined,
        onChange: (value: string | null) => setClauses({ ...clauses.value, [field.key]: value }),
        renderValue: (option: SelectorOptionData) => `${field.label} is ${option.label ?? option.value}`
    })));
    const viewOptions = (h(VStack, { gap: 3, style: styles.viewPanel }, { default: () => [
            h(Heading, { level: 3 }, { default: () => ["Columns"] }),
            h(CheckboxList, {
                label: "Displayed columns",
                isLabelHidden: true,
                density: "compact",
                value: columnKeys.value,
                onChange: setColumnKeys
            }, { default: () => [COLUMNS.map(column => (h(CheckboxListItem, { key: column.key, value: column.key, label: String(column.header) })))] })
        ] }));
    return (h(Section, {
        variant: "transparent",
        padding: 2,
        width: "100%",
        height: "100%"
    }, { default: () => [
            h(Toolbar, {
                label: "Job filters",
                size: "sm",
                dividers: ['bottom'],
                startContent: h(HStack, {
                    gap: 2,
                    vAlign: "center",
                    wrap: "nowrap",
                    style: styles.toolbarRow
                }, { default: () => [
                        h(StackItem, { style: styles.searchSlot }, { default: () => [h(TextInput, {
                                    label: "Search jobs",
                                    isLabelHidden: true,
                                    placeholder: "Search",
                                    size: "sm",
                                    width: "100%",
                                    value: search.value,
                                    onChange: setSearch,
                                    startIcon: SearchIcon,
                                    hasClear: true
                                })] }),
                        h(StackItem, { size: "fill", style: styles.clauseSlot }, { default: () => [
                                h(OverflowList, {
                                    behavior: "observeParent",
                                    gap: 2,
                                    style: styles.clauseList,
                                    minVisibleItems: 0,
                                    overflowRenderer: (overflowItems: OverflowItem[]) => (h(Popover, {
                                        placement: "below",
                                        alignment: "start",
                                        width: 240,
                                        label: `${overflowItems.length} more filters`
                                    }, {
                                        content: () => h(VStack, { gap: 2 }, { default: () => [overflowItems.map(({ child, index }) => (h(Stack, { key: index, direction: "vertical" }, { default: () => [child] })))] }),
                                        default: () => [h(Button, {
                                                label: `+${overflowItems.length}`,
                                                tooltip: `${overflowItems.length} more filters`,
                                                variant: "ghost",
                                                size: "sm",
                                                style: styles.overflowChip
                                            })]
                                    }))
                                }, { default: () => clauseControls }),
                                h(HStack, {
                                    gap: 2,
                                    vAlign: "center",
                                    wrap: "nowrap",
                                    style: styles.readout
                                }, { default: () => [
                                        h(Text, { type: "supporting", color: "secondary" }, { default: () => [
                                                results.value.length,
                                                " of ",
                                                JOBS.length
                                            ] }),
                                        hasFilters && (h(Fragment, null, [
                                            h(Text, { type: "supporting", color: "secondary" }, { default: () => ["\u2022"] }),
                                            h(Link, { type: "supporting", onClick: clearAll }, { default: () => ["Clear all"] })
                                        ]))
                                    ] })
                            ] }),
                        h(Popover, { placement: "below", alignment: "end", label: "View options" }, {
                            content: () => viewOptions,
                            default: () => [h(Button, {
                                    label: "View options",
                                    tooltip: "View options",
                                    isIconOnly: true,
                                    variant: "ghost",
                                    size: "sm",
                                    icon: h(Icon, { icon: ColumnSettingsIcon, size: "sm", color: "secondary" })
                                })]
                        })
                    ] })
            }),
            results.value.length === 0 ? (h(EmptyState, { isCompact: true, title: "No jobs match these filters", actions: h(Button, { label: "Clear all", size: "sm", onClick: clearAll }) })) : (h(Table, {
                idKey: "id",
                density: "compact",
                textOverflow: "truncate",
                columns: COLUMNS.filter(column => columnKeys.value.includes(column.key)),
                data: results.value
            }))
        ] }));
    };
  },
});
</script>
