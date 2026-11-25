// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {InjectionKey, Ref} from 'vue';
import type {SearchableItem} from './Tokenizer.types';

export const TokenizerClearAllMessageContext: InjectionKey<Readonly<Ref<string>>> =
  Symbol('TokenizerClearAllMessage');

export const TokenizerItemRemovableContext: InjectionKey<(item: SearchableItem) => boolean> =
  Symbol('TokenizerItemRemovable');
