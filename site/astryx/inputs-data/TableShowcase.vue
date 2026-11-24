<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { STable } from '../../../src'
const users = [{id:'1',name:'Alice Johnson',email:'alice@example.com',role:'Engineer',age:30},{id:'2',name:'Bob Smith',email:'bob@example.com',role:'Designer',age:25},{id:'3',name:'Charlie Brown',email:'charlie@example.com',role:'PM',age:35}]
const columns = [{key:'name',label:'Name',value:(r:any)=>r.name},{key:'email',label:'Email',value:(r:any)=>r.email},{key:'role',label:'Role',value:(r:any)=>r.role},{key:'age',label:'Age',value:(r:any)=>r.age}]
const rowKey = (row: {id:string}) => row.id
</script>
<template><STable :rows="users" :columns="columns" :row-key="rowKey" label="Users" highlight-on-hover /></template>
