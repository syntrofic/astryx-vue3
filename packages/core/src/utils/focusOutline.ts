// Copyright (c) Meta Platforms, Inc. and affiliates.
import {cx, toStyle, type ClassInput, type XStyle} from './mergeProps';

import './focusOutline.css';

/** Bind to the element that paints this style. */
export const focusOutlineStyles = {
  focusVisible: 'astryx-focus-outline--focus-visible',
  focusWithin: 'astryx-focus-outline--focus-within',
  focusWithinFirstChild: 'astryx-focus-outline--focus-within-first-child',
  focusWithinCombobox: 'astryx-focus-outline--focus-within-combobox',
  suppressed: 'astryx-focus-outline--suppressed',
  publishFocusVisibleVars: 'astryx-focus-outline--publish-focus-visible-vars',
  focusWithinOrPublished: 'astryx-focus-outline--focus-within-or-published',
} as const;

/** Compose the focus outline class with Vue class and inline style bindings. */
function focusProps(base: string) {
  return (...bindings: (ClassInput | {class?: ClassInput; style?: XStyle})[]) => {
    const classes: ClassInput[] = [base];
    const styles: XStyle[] = [];
    for (const binding of bindings) {
      if (binding && typeof binding === 'object' && !Array.isArray(binding) &&
          ('class' in binding || 'style' in binding)) {
        const props = binding as {class?: ClassInput; style?: XStyle};
        classes.push(props.class);
        styles.push(props.style);
      } else {
        classes.push(binding);
      }
    }
    return {class: cx(...classes), style: toStyle(...styles)};
  };
}

export const focusOutlineProps = {
  focusVisible: focusProps(focusOutlineStyles.focusVisible),
  focusWithin: focusProps(focusOutlineStyles.focusWithin),
  focusWithinFirstChild: focusProps(focusOutlineStyles.focusWithinFirstChild),
  suppressed: focusProps(focusOutlineStyles.suppressed),
  publishFocusVisibleVars: focusProps(focusOutlineStyles.publishFocusVisibleVars),
  focusWithinOrPublished: focusProps(focusOutlineStyles.focusWithinOrPublished),
};
