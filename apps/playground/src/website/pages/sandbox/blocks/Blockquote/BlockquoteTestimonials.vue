<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script lang="ts">
import {defineComponent, h} from 'vue';
import {Blockquote, Card, Grid, GridSpan} from '@syntrofic/core';

export default defineComponent({
  name: "BlockquoteTestimonials",
  setup() {
    return () => (h(Grid, { columns: 2, gap: 3, style: { maxWidth: "600px" } }, { default: () => [
            h(Card, { padding: 4 }, { default: () => [h(Blockquote, { cite: "Sarah K., Lead Engineer" }, { default: () => ["Shipping UI has never been this fast. Our team went from design to production in a single afternoon."] })] }),
            h(Card, { padding: 4 }, { default: () => [h(Blockquote, { cite: "Marcus T., Product Designer" }, { default: () => ["The token system means every new screen just looks right \u2014 no manual color or spacing decisions."] })] }),
            h(GridSpan, { columns: 2 }, { default: () => [h(Card, { padding: 4 }, { default: () => [h(Blockquote, { cite: "Priya L., Engineering Manager" }, { default: () => ["Onboarding a new engineer used to take a week of design review. Now they're shipping accessible, polished components on day one."] })] })] })
        ] }));
  },
});
</script>
