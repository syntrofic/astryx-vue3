// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file `astryx docs authoring/templates/template-grading-rubric`:
 * complete scoring rules for page and block template quality.
 */

/**
 * The single source of rubric version, grade bands, category ids, and weights.
 * The agent-grading guide and any grading tool import this constant; the
 * detailed scoring rules live in the sections below.
 */
export const TEMPLATE_RUBRIC = Object.freeze({
  version: '1.4',
  minimumScore: 75,
  minimumGrade: 'B',
  grades: Object.freeze([
    Object.freeze({
      grade: 'A',
      min: 90,
      max: 100,
      meaning: 'Exemplary. Copy-ready with no known quality problems.',
    }),
    Object.freeze({
      grade: 'B',
      min: 75,
      max: 89,
      meaning: 'Good. Minor issues may remain, but the template is usable.',
    }),
    Object.freeze({
      grade: 'C',
      min: 60,
      max: 74,
      meaning: 'Needs work before publication.',
    }),
    Object.freeze({
      grade: 'D',
      min: 40,
      max: 59,
      meaning: 'Poor. Significant rewrites are needed.',
    }),
    Object.freeze({
      grade: 'F',
      min: 0,
      max: 39,
      meaning: 'Failing. The template teaches or produces bad patterns.',
    }),
  ]),
  categories: Object.freeze([
    Object.freeze({
      id: 'component_purity',
      title: 'Astryx component purity',
      max: 30,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'icon_purity',
      title: 'Icon purity',
      max: 15,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'custom_css',
      title: 'Custom CSS',
      max: 15,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'layout_structure',
      title: 'Layout & structure',
      max: 15,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'doc_metadata',
      title: 'Doc metadata',
      max: 10,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'image_handling',
      title: 'Image handling',
      max: 5,
      guide: 'template-grading-rubric',
    }),
    Object.freeze({
      id: 'code_quality',
      title: 'Code quality',
      max: 10,
      guide: 'template-grading-rubric',
    }),
  ]),
});

