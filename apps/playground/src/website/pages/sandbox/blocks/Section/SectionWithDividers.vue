<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Heading, Section, Stack, Text} from '@syntrofic/core';

export default defineComponent({
  name: "SectionWithDividers",
  setup() {
    return () => (h(Stack, { direction: "vertical", gap: 0 }, { default: () => [
            h(Section, { variant: "section", padding: 5, dividers: ['bottom'] }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Heading, { level: 4 }, { default: () => ["Account"] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Manage your profile, email, and password."] })
                        ] })] }),
            h(Section, { variant: "section", padding: 5, dividers: ['bottom'] }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Heading, { level: 4 }, { default: () => ["Notifications"] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Choose what updates you receive and how."] })
                        ] })] }),
            h(Section, { variant: "section", padding: 5 }, { default: () => [h(Stack, { direction: "vertical", gap: 1 }, { default: () => [
                            h(Heading, { level: 4 }, { default: () => ["Privacy"] }),
                            h(Text, { type: "body", color: "secondary" }, { default: () => ["Control who can see your activity and data."] })
                        ] })] })
        ] }));
  },
});
</script>
