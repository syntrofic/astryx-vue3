import {computed, type ComputedRef} from 'vue';
import {useCompactDefinition} from '../theme/useTheme';
import {TOUCH_QUERY} from './mediaQuery';
import {useMediaQuery} from './useMediaQuery';

interface TouchPresentation {
  readonly isTouch: boolean;
  readonly isCompact: boolean;
}

export function useTouchPresentation(serverDefault: Partial<TouchPresentation> = {}): ComputedRef<TouchPresentation> {
  const compact = useCompactDefinition();
  const isTouch = useMediaQuery(TOUCH_QUERY, serverDefault.isTouch ?? false);
  const isCompact = useMediaQuery(() => compact.value.query, serverDefault.isCompact ?? false);
  return computed(() => ({isTouch: isTouch.value, isCompact: isCompact.value}));
}
