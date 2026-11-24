<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SNumberField } from '../../../src'; const value=ref(2.5)</script><template><SNumberField v-model="value" label="Weight" units="kg" :format-options="{minimumFractionDigits:1,maximumFractionDigits:1}" /></template>
