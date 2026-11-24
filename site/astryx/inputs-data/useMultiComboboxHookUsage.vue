<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { useMultiCombobox } from '../../../src'
const options=[{value:'name',label:'Name'},{value:'email',label:'Email'},{value:'role',label:'Role'}]
const open=ref(false), selected=ref<string[]>([])
const combo=useMultiCombobox(()=>({selectableItems:options,listboxId:'column-options',isOpen:open.value,hasSearch:false,hasValue:selected.value.length>0,onOpen:()=>{open.value=true},onClose:()=>{open.value=false},onToggle:value=>{selected.value=selected.value.includes(value)?selected.value.filter(x=>x!==value):[...selected.value,value]}}))
</script>
<template><section><button type="button" :aria-expanded="open" @click="open=!open">{{selected.length?selected.join(', '):'Choose columns'}}</button><ul v-if="open" v-bind="combo.getListboxProps()"><li v-for="(option,index) in options" :key="option.value" v-bind="combo.getOptionProps(index)">{{option.label}}</li></ul><p>{{selected.length}} columns selected</p></section></template>
