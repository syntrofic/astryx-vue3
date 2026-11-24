<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { SOverflowList } from '../../../src'; const items=['Accessibility','Components','Documentation','Design systems','Vue'].map((label,i)=>({id:String(i),label}))</script><template><SOverflowList :items="items" label="Topics" :max-rows="2" :gap="8"/></template>
