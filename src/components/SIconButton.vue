<script lang="ts">
import { defineComponent, h } from 'vue'
import SButton from './SButton.vue'

export default defineComponent({
  name: 'SIconButton',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h(SButton, { ...attrs, iconOnly: true }, slots)
  },
})
</script>
