<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SDateTimeInput } from '../../../src'; const value=ref()</script><template><SDateTimeInput v-model="value" label="Appointment" required :status="{type:'error',message:'Choose a date and time.'}" /></template>
