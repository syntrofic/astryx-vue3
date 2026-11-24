<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableSortableState } from '../../../src'; const rows=[{name:'Bob'},{name:'Alice'}]; const columns=[{key:'name',label:'Name',value:(row:{name:string})=>row.name,sortable:true}]; const sortable=useTableSortableState({data:rows,columns,defaultSort:[{key:'name',direction:'ascending'}]})</script>
<template><p>Sorted rows: {{sortable.sortedData.map(row=>row.name).join(', ')}}</p></template>
