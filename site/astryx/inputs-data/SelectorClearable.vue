<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SSelect } from '../../../src'; const value=ref('pear'); const options=[{label:'Apple',value:'apple'},{label:'Pear',value:'pear'},{label:'Peach',value:'peach'}]</script><template><SSelect v-model="value" label="Fruit" :options="options" clearable /></template>
