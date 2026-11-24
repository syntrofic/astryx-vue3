<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SPagination } from '../../../src'; const page=ref(3)</script><template><SPagination v-model="page" label="Featured items" :total-pages="8" variant="dots" /></template>
