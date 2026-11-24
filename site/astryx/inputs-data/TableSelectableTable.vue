<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { STable } from '../../../src'
const rows=[{id:'1',name:'Alice Johnson',email:'alice@example.com',role:'Engineer',age:30},{id:'2',name:'Bob Smith',email:'bob@example.com',role:'Designer',age:25},{id:'3',name:'Charlie Brown',email:'charlie@example.com',role:'PM',age:35}]
const columns=[{key:'name',label:'Name',value:(r:any)=>r.name,sortable:true},{key:'email',label:'Email',value:(r:any)=>r.email,sortable:true},{key:'role',label:'Role',value:(r:any)=>r.role,sortable:true},{key:'age',label:'Age',value:(r:any)=>r.age,sortable:true}]
const sortableColumns=columns
const rowKey=(row:{id:string})=>row.id
const selected=ref([])
const sort=ref(null)
const rowStatus=(row:{role:string})=>row.role==='Engineer'?{status:'success' as const,label:'Active'}:undefined
const rowIndex={label:{value:'Row'},numberFor:(_row:unknown,index:number)=>index+1}
</script>
<template><STable v-model:selected="selected" :rows="rows" :columns="columns" :row-key="rowKey" label="Team members" selection-mode="multiple" /></template>
