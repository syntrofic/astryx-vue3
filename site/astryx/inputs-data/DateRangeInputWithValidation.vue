<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SDateRangePicker } from '../../../src'; const range=ref()</script><template><SDateRangePicker v-model="range" label="Reservation dates" required :status="{type:'error',message:'Select both dates.'}" /></template>
