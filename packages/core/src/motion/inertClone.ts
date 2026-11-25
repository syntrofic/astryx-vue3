// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/inertClone.ts（127 行，逐函数等价）

/**
 * @file inertClone.ts
 * @input DOM
 * @output `inertClone`（不参与页面的深克隆）与 `paintedBackground`（元素实际
 *   显示的背景）
 * @position motion foundation（DOM，无 Vue）；`transientCopy.ts` 在克隆上构建
 *   swap/图层离场的副本，List reorder 在它上面构建拖拽预览。
 */

/** 表单可拥有的控件。 */
const FORM_CONTROLS =
  'button, fieldset, input, object, output, select, textarea';

function isFormAssociated(
  node: Element,
  registry: CustomElementRegistry | undefined,
): boolean {
  if (!node.localName.includes('-')) {
    return false;
  }
  const definition = registry?.get(node.localName) as
    | {formAssociated?: boolean}
    | undefined;
  return definition?.formAssociated === true;
}

/**
 * 把 `source` 的像素画到 `canvas` 上（同尺寸）。读回为空（不可读的 WebGL
 * canvas、被污染的、空白的）时返回 false。
 */
function paintCanvas(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement | undefined,
): boolean {
  if (canvas.width === 0 || canvas.height === 0) {
    return true;
  }
  const context = canvas.getContext('2d', {willReadFrequently: true});
  if (context == null || source === undefined) {
    // 无 2D canvas（测试环境）：没有可画也没有可判断的。
    return true;
  }
  try {
    context.drawImage(source, 0, 0);
    const {data} = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let index = 3; index < data.length; index += 4) {
      if (data[index] !== 0) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * 不参与页面的 `element` 深克隆：没有 id / test id，不加入表单与 radio 组
 * （复制一个选中的 radio 会把真身取消选中），没有 label 指向真控件，复制的
 * frame/media 不加载任何东西，没有 anchor name；它是 inert 且对辅助技术隐藏。
 * 含「读回为空的 canvas」的内容不克隆（返回 null）。
 */
export function inertClone(element: HTMLElement): HTMLElement | null {
  const copy = element.cloneNode(true) as HTMLElement;
  const sourceNodes = [element, ...element.querySelectorAll('*')];
  const copyNodes = [copy, ...copy.querySelectorAll('*')];
  for (const node of copyNodes) {
    for (const name of ['id', 'data-testid', 'name', 'for', 'autofocus']) {
      node.removeAttribute(name);
    }
  }
  // 与活 anchor 同名的第二个元素会让引擎每帧重排（而副本在移动）。
  const view = element.ownerDocument.defaultView;
  sourceNodes.forEach((source, index) => {
    const name = view
      ?.getComputedStyle(source)
      .getPropertyValue('anchor-name');
    if (name != null && name !== '' && name !== 'none') {
      (copyNodes[index] as Partial<ElementCSSInlineStyle>).style?.setProperty(
        'anchor-name',
        'none',
      );
    }
  });
  // 副本若落在 `<form>` 里就会加入它，复制的空 `required` 字段会阻止提交。
  // `form=""` 不匹配任何 form id，于是没有 form 拥有副本控件（form-associated
  // 自定义元素同理）。
  const registry = element.ownerDocument.defaultView?.customElements;
  for (const node of copyNodes) {
    if (node.matches(FORM_CONTROLS) || isFormAssociated(node, registry)) {
      node.setAttribute('form', '');
    }
  }
  for (const node of copy.querySelectorAll(
    'iframe, video, audio, source, embed, object',
  )) {
    for (const name of ['src', 'srcdoc', 'data', 'autoplay']) {
      node.removeAttribute(name);
    }
  }
  // 克隆的 canvas 是空白的：逐个画上源像素。含读回为空的 canvas 的内容不复制。
  const sources = element.querySelectorAll('canvas');
  const canvases = Array.from(copy.querySelectorAll('canvas'));
  if (!canvases.every((canvas, index) => paintCanvas(canvas, sources[index]))) {
    return null;
  }
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('inert', '');
  copy.style.pointerEvents = 'none';
  return copy;
}

/** `element` 实际显示的背景：它自己的，或最近祖先的。 */
export function paintedBackground(element: Element): string {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (color !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(color)) {
      return color;
    }
  }
  return 'Canvas';
}
