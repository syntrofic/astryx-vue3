// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey, Ref} from 'vue';
export const transferListBusy: InjectionKey<Readonly<Ref<boolean>>> = Symbol('TransferListBusy');
