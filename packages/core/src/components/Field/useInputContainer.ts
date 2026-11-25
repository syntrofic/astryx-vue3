// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {ClickableContainerResult} from '../../composables/useClickableContainer';

export {useInputContainer, type UseInputContainerOptions} from '../../composables/useInputContainer';

/** The wrapper handlers exposed by the Field entry before pointer delegation. */
export type UseInputContainerReturn = Pick<ClickableContainerResult, 'onClick' | 'onMouseUp'>;
