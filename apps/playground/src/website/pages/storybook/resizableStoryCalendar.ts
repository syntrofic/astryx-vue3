// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType} from 'vue';
import {Text} from '@syntrofic/core';
import {useResizable, type PillPlacement, type ResizeHandleProps} from '@syntrofic/core/Resizable';
import {grip, resizableStory as story} from './resizableStorySupport';

type Position = NonNullable<ResizeHandleProps['position']>;
const PX_PER_HOUR = 48;
const CalendarEvent = defineComponent({
  props: {
    testId: {type: String, required: true},
    minutes: {type: Number, required: true},
    initialTop: {type: Number, required: true},
    pillPlacement: {type: String as PropType<PillPlacement>, required: true},
    position: {type: String as PropType<Position>, required: true},
  },
  setup(props) {
    const region = useResizable({defaultSize: props.minutes / 60 * PX_PER_HOUR, minSize: PX_PER_HOUR / 8, direction: 'vertical'});
    const top = ref(props.initialTop);
    let move: {y: number; top: number} | null = null;
    const clearMove = () => { move = null; };
    return () => h('div', {
      'data-testid': props.testId, 'data-top': top.value,
      style: {
        position: 'absolute', insetInline: '8px', top: `${top.value}px`, height: `${region.size}px`,
        display: 'flex', flexDirection: 'column', overflow: 'visible',
        borderRadius: 'var(--radius-element)', backgroundColor: 'var(--color-background-muted)',
      },
    }, [
      h('div', {
        'data-testid': `${props.testId}-body`,
        style: {flexGrow: 1, minHeight: 0, cursor: 'move', touchAction: 'none'},
        onPointerdown: (event: PointerEvent) => {
          move = {y: event.clientY, top: top.value};
          (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        },
        onPointermove: (event: PointerEvent) => {
          if (move) top.value = move.top + event.clientY - move.y;
        },
        onPointerup: clearMove, onPointercancel: clearMove,
      }, [h(Text, {type: 'supporting'}, () => `${props.minutes} min`)]),
      grip(region, `Resize the ${props.minutes}-minute event`, {
        direction: 'vertical', position: props.position, pillPlacement: props.pillPlacement,
      }),
    ]);
  },
});

export const GrabZoneOnShortItems = {
  ...story('GrabZoneOnShortItems', args => () => h('div', {
    style: {
      position: 'relative', width: '240px', height: '192px',
      border: '1px solid var(--color-border)', borderRadius: 'var(--radius-container)',
    },
  }, [
    h(CalendarEvent, {testId: 'thirty', minutes: 30, initialTop: 24, pillPlacement: args.pillPlacement as PillPlacement, position: args.position as Position}),
    h(CalendarEvent, {testId: 'fifteen', minutes: 15, initialTop: 120, pillPlacement: args.pillPlacement as PillPlacement, position: args.position as Position}),
  ]), {pillPlacement: 'auto', position: 'inline'}),
  rtlAudit: {D5: {physical: 'resize-handle', within: '.astryx-resize-handle__pill--vertical'}},
  argOptions: {pillPlacement: ['auto', 'start', 'center', 'end'], position: ['inline', 'overlay']},
};
