<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { STokenizer } from '../../../src'; const values=ref(['alpha','beta']); const options=['alpha','beta','gamma'].map(x=>({label:x,value:x}))</script><template><STokenizer v-model="values" label="Tags" :options="options" clearable clear-label="Clear all tags" /></template>
