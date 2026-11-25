// Copyright (c) Meta Platforms, Inc. and affiliates.
import PresentedHitTestingLab from './presentedHitTestingStory.vue';
import type {Fixture} from './storyCatalog';

export default [{
  name: 'PresentedHitTesting', title: 'Presented hit testing', layout: 'fullscreen', view: PresentedHitTestingLab,
}] satisfies readonly Fixture[];
