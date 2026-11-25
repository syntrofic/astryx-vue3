<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Avatar, Badge, Card, Carousel, Stack, Text} from '@syntrofic/core';

const TEAM = [
    { name: 'Alice Chen', role: 'Engineering Lead', color: 'blue' as const },
    { name: 'Bob Smith', role: 'Product Designer', color: 'purple' as const },
    { name: 'Carol Davis', role: 'Product Manager', color: 'green' as const },
    { name: 'Andrew Thomas', role: 'Design Manager', color: 'red' as const },
    { name: 'Gina Wilson', role: 'Software Engineer', color: 'orange' as const },
];
export default defineComponent({
  name: "CarouselSnap",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 3, style: { maxWidth: "520px", padding: "8px" } }, { default: () => [
            h(Text, { type: "body", weight: "bold" }, { default: () => ["Team members"] }),
            h(Carousel, {
                gap: 2,
                hasSnap: true,
                hasButtons: true,
                "aria-label": "Team members"
            }, { default: () => [TEAM.map(person => (h(Card, { key: person.name, width: 180, minHeight: 140 }, { default: () => [h(Stack, { direction: "vertical", gap: 3, hAlign: "center" }, { default: () => [
                                    h(Avatar, { name: person.name, size: "lg" }),
                                    h(Stack, { direction: "vertical", gap: 1, hAlign: "center" }, { default: () => [
                                            h(Text, { type: "body", weight: "bold" }, { default: () => [person.name] }),
                                            h(Badge, { variant: person.color, label: person.role })
                                        ] })
                                ] })] })))] })
        ] }));
  },
});
</script>
