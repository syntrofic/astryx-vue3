<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { SOverflowList } from '../../../src'; const items=['Queued','Running','Paused','Complete','Failed'].map((label,i)=>({id:String(i),label}))</script><template><SOverflowList :items="items" label="Job statuses" presentation="count" more-label="Other statuses"/></template>
