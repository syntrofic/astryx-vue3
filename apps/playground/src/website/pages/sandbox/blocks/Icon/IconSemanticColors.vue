<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {HStack, Icon, Text, VStack} from '@syntrofic/core';

export default defineComponent({
  name: "IconSemanticColors",
  setup() {
    return () => (h(HStack, { gap: 4, wrap: "wrap" }, { default: () => [
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "search", color: "primary" }),
                    h(Text, { type: "supporting" }, { default: () => ["primary"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "menu", color: "secondary" }),
                    h(Text, { type: "supporting" }, { default: () => ["secondary"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "info", color: "tertiary" }),
                    h(Text, { type: "supporting" }, { default: () => ["tertiary"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "clock", color: "disabled" }),
                    h(Text, { type: "supporting" }, { default: () => ["disabled"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "calendar", color: "accent" }),
                    h(Text, { type: "supporting" }, { default: () => ["accent"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "success", color: "success" }),
                    h(Text, { type: "supporting" }, { default: () => ["success"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "error", color: "error" }),
                    h(Text, { type: "supporting" }, { default: () => ["error"] })
                ] }),
            h(VStack, { gap: 1, hAlign: "center" }, { default: () => [
                    h(Icon, { icon: "warning", color: "warning" }),
                    h(Text, { type: "supporting" }, { default: () => ["warning"] })
                ] })
        ] }));
  },
});
</script>
