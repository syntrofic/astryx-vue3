<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {computed, defineComponent, h, ref, type PropType} from 'vue';
import {ComplexSelector, Text, TextInput, TreeList, VStack, type TreeListItemData} from '@syntrofic/core';

interface DestinationNode {
    id: string;
    label: string;
    path: string;
    children?: DestinationNode[];
}
interface Destination {
    id: string;
    label: string;
    path: string;
}
const destinationTree: DestinationNode[] = [
    {
        id: 'workspace',
        label: 'Workspace',
        path: '/Workspace',
        children: [
            {
                id: 'research',
                label: 'Research',
                path: '/Workspace/Research',
                children: [
                    {
                        id: 'field-notes',
                        label: 'Field notes',
                        path: '/Workspace/Research/Field notes',
                    },
                    {
                        id: 'interviews',
                        label: 'Interviews',
                        path: '/Workspace/Research/Interviews',
                    },
                ],
            },
            {
                id: 'roadmap',
                label: 'Roadmap',
                path: '/Workspace/Roadmap',
            },
        ],
    },
    {
        id: 'teams',
        label: 'Teams',
        path: '/Teams',
        children: [
            {
                id: 'design-systems',
                label: 'Design systems',
                path: '/Teams/Design systems',
                children: [
                    {
                        id: 'accessibility',
                        label: 'Accessibility',
                        path: '/Teams/Design systems/Accessibility',
                    },
                ],
            },
        ],
    },
];
function matches(node: DestinationNode, query: string): boolean {
    if (node.label.toLowerCase().includes(query.value)) {
        return true;
    }
    return (node.children ?? []).some(child => matches(child, query.value));
}
function filterTree(nodes: DestinationNode[], query: string): DestinationNode[] {
    if (!query.value) {
        return nodes;
    }
    return nodes
        .filter(node => matches(node, query.value))
        .map(node => ({
        ...node,
        children: node.children ? filterTree(node.children, query.value) : undefined,
    }));
}
function toItems(nodes: DestinationNode[], selectedId: string, onSelect: (value: Destination) => void): TreeListItemData[] {
    return nodes.map(node => {
        const hasChildren = (node.children ?? []).length > 0;
        return {
            id: node.id,
            label: node.label,
            isSelected: node.id === selectedId,
            isExpanded: true,
            onClick: hasChildren
                ? undefined
                : () => onSelect({ id: node.id, label: node.label, path: node.path }),
            children: hasChildren
                ? toItems(node.children ?? [], selectedId, onSelect)
                : undefined,
        };
    });
}
const DestinationSearch = defineComponent({props: {value: {type: Object as PropType<Destination>, required: true}, onChange: {type: Function as PropType<(v: Destination) => void>, required: true}, close: Function as PropType<() => void>}, setup(props) {
    const query = ref('');
    const setQuery = (next: typeof query.value) => { query.value = next; };
    const items = computed(() => toItems(filterTree(destinationTree, query.value.toLowerCase()), props.value.id, next => {
        props.onChange(next);
        props.close?.();
    }));
    return () => (h(VStack, { gap: 3, style: { width: "360px" } }, { default: () => [
            h(TextInput, {
                label: "Search destinations",
                isLabelHidden: true,
                value: query.value,
                onChange: setQuery,
                hasClear: true,
                placeholder: "Search folders or teams"
            }),
            items.value.length > 0 ? (h(TreeList, { items: items.value, density: "compact" })) : (h(Text, { type: "supporting", color: "secondary" }, { default: () => ["No matching destinations."] }))
        ] }));
}});
export default defineComponent({
  name: "ComplexSelectorTreeSearch",
  setup() {
    const value = ref<Destination>({
        id: 'accessibility',
        label: 'Accessibility',
        path: '/Teams/Design systems/Accessibility',
    });
    const setValue = (next: Destination) => { value.value = next; };
    return () => (h(ComplexSelector, {
        label: "Destination",
        description: "Search and browse nested folders.",
        value: value.value,
        onChange: setValue,
        triggerLabel: value.value.path,
        controlStyle: { width: "360px" },
        children: (selectedValue: Destination, onChange: (value: Destination) => void, close: () => void) => (h(DestinationSearch, { value: selectedValue, onChange: onChange, close: close }))
    }));
  },
});
</script>
