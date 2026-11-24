<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SPagination } from '../../../src'; const page=ref(1); const size=ref(20)</script><template><SPagination v-model="page" label="Results" :total-items="200" :page-size="size" :page-size-options="[10,20,50]" v-model:page-size="size" /></template>
