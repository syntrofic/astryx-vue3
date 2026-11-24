<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { SOverflowList } from '../../../src'; const items=[{id:'1',label:'Design'},{id:'2',label:'Engineering'},{id:'3',label:'Product'},{id:'4',label:'Research'},{id:'5',label:'Operations'}]</script><template><SOverflowList :items="items" label="Teams" more-label="More teams"/></template>
