// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useImperativeAlertDialog} from '@syntrofic/core/AlertDialog';
import {useToast} from '@syntrofic/core/Toast';

export const variants = [
  {variant: 'primary', label: 'Primary'}, {variant: 'secondary', label: 'Secondary'},
  {variant: 'ghost', label: 'Ghost'}, {variant: 'destructive', label: 'Destructive'},
] as const;

export function useButtonBlockActions() {
  const showToast = useToast();
  const confirm = useImperativeAlertDialog();
  const Confirmation = () => confirm.element.value;
  function runVariant(variant: typeof variants[number]['variant']) {
    if (variant !== 'destructive') {
      showToast({body: `Demo: the ${variant} action would run here`});
      return;
    }
    confirm.show({
      title: 'Run the destructive action?',
      description: "This demo won't change anything.",
      actionLabel: 'Continue',
      onAction: () => {
        confirm.hide();
        showToast({body: 'Demo: the destructive action would run here'});
      },
    });
  }
  return {Confirmation, runVariant};
}
