<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SPagination } from '../../../src'; const page=ref(1)</script><template><SPagination v-model="page" label="Orders" :total-items="84" :page-size="12" variant="compact" /></template>
