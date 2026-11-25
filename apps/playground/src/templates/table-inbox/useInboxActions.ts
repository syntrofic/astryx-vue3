// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useImperativeAlertDialog} from '@syntrofic/core/AlertDialog';
import {useToast} from '@syntrofic/core/Toast';
import type {Conversation} from './inboxData';
import {ROW_ACTIONS, type InboxActionId} from './inboxIcons';

export function useInboxActions() {
  const toast = useToast();
  const confirmation = useImperativeAlertDialog();
  const Confirmation = () => confirmation.element.value;

  function runAction(id: InboxActionId, conversation?: Conversation) {
    const action = ROW_ACTIONS.find(candidate => candidate.id === id);
    if (!action) return;
    const subject = conversation ? `“${conversation.subject}”` : 'the selected conversations';
    const uniqueID = conversation ? `${id}-${conversation.id}` : `bulk-${id}`;
    if (id === 'delete') {
      confirmation.show({
        title: `Delete ${subject}?`,
        description: "This demo won't delete anything.",
        actionLabel: 'Delete',
        onAction: () => {
          confirmation.hide();
          toast({body: `Demo: ${subject} would be deleted here`, uniqueID});
        },
      });
    } else {
      toast({body: `Demo: ${action.label} would run on ${subject} here`, uniqueID});
    }
  }

  return {runAction, Confirmation};
}
