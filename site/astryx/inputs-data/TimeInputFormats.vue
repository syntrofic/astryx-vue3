<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { STimeField } from '../../../src'; const value=ref()</script><template><STimeField v-model="value" label="Departure" locale="en-GB" :hour-cycle="24" granularity="second" /></template>
