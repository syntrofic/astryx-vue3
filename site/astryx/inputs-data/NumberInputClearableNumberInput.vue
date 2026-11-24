<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SNumberField } from '../../../src'; const value=ref(12)</script><template><SNumberField v-model="value" label="Items" clearable clear-label="Clear quantity" /></template>
