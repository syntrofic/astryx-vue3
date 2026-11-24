<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { useCombobox } from '../../../src'
const options=[{value:'apple',label:'Apple'},{value:'pear',label:'Pear'},{value:'peach',label:'Peach'}]
const open=ref(false), selected=ref('')
const combo=useCombobox(()=>({selectableItems:options,listboxId:'fruit-options',isOpen:open.value,hasSearch:false,onOpen:()=>{open.value=true},onClose:()=>{open.value=false},value:selected.value,onSelect:value=>{selected.value=value}}))
</script>
<template><section><button type="button" :aria-expanded="open" @click="open=!open">{{selected||'Choose fruit'}}</button><ul v-if="open" v-bind="combo.getListboxProps()"><li v-for="(option,index) in options" :key="option.value" v-bind="combo.getOptionProps(index)">{{option.label}}</li></ul><p>Highlighted item: {{combo.highlightedIndex+1}}</p></section></template>
