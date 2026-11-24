<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { SOverflowList } from '../../../src'; const items=Array.from({length:8},(_,i)=>({id:String(i),label:`Step ${i+1}`}))</script><template><SOverflowList :items="items" label="Workflow steps" collapse-from="start" :min-visible-items="2"/></template>
