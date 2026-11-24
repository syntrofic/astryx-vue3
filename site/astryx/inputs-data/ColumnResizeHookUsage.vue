<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableColumnResize } from '../../../src'; const columns=[{key:'name',label:'Name',value:(r:any)=>r.name,resizable:true},{key:'role',label:'Role',value:(r:any)=>r.role,resizable:true}]; const resize=useTableColumnResize({columns})</script>
<template><p>{{resize.label(columns[0])}} · {{resize.label(columns[1])}}</p></template>
