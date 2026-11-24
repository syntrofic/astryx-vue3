<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { STokenizer } from '../../../src'; const values=ref(['critical']); const options=['Critical','High','Normal'].map(x=>({label:x,value:x.toLowerCase()}))</script><template><STokenizer v-model="values" label="Priority" :options="options" max-entries="3" /></template>
