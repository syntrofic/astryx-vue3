// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {
  $createParagraphNode, $createRangeSelection, $getNearestNodeFromDOMNode, $insertNodes,
  $isDecoratorNode, $isRootOrShadowRoot, $setSelection, COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_LOW, createCommand, DecoratorNode, DROP_COMMAND, PASTE_COMMAND,
  type DOMConversionMap, type DOMConversionOutput, type DOMExportOutput, type EditorConfig,
  type LexicalCommand, type LexicalEditor, type LexicalNode, type NodeKey, type SerializedLexicalNode,
  type Spread,
} from 'lexical';
import StoryImage from './richTextEditorStoryImage.vue';
function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export interface ImageSample {
  readonly key: string;
  readonly label: string;
  readonly altText: string;
  readonly src: string;
}

export const IMAGE_SAMPLES: ReadonlyArray<ImageSample> = [
  {
    key: 'landscape',
    label: 'Landscape (640 × 360)',
    altText:
      'An illustration of layered hills under a rising sun, in blues and greens',
    src: svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360" role="img">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0064E0"/>
      <stop offset="100%" stop-color="#9BD1FF"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" fill="url(#sky)"/>
  <circle cx="470" cy="118" r="46" fill="#FFD96B"/>
  <path d="M0 268 L150 186 L286 268 Z" fill="#0B6E3E"/>
  <path d="M196 288 L372 164 L556 288 Z" fill="#0D8626"/>
  <path d="M398 300 L540 214 L640 300 Z" fill="#115E3A"/>
  <rect y="286" width="640" height="74" fill="#09441F"/>
</svg>`),
  },
  {
    key: 'swatch',
    label: 'Square swatch (240 × 240)',
    altText: 'A square swatch of concentric rounded squares in warm colours',
    src: svgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" role="img">
  <rect width="240" height="240" rx="16" fill="#E9AF08"/>
  <rect x="36" y="36" width="168" height="168" rx="14" fill="#EB6E00"/>
  <rect x="78" y="78" width="84" height="84" rx="12" fill="#E3193B"/>
</svg>`),
  },
];

/* ------------------------------------------------------------------ *
 * The node
 * ------------------------------------------------------------------ */

/** The serialized `type` of an image, for readouts that walk stored state. */
export const IMAGE_NODE_TYPE = 'playground-image';

export interface ImagePayload {
  readonly src: string;
  readonly altText: string;
  /** Rendered width in pixels; `null` is the image's own size. */
  readonly width?: number | null;
}

export type SerializedImageNode = Spread<
  {src: string; altText: string; width: number | null},
  SerializedLexicalNode
>;


function $convertImageElement(element: HTMLElement): DOMConversionOutput {
  const image = element as HTMLImageElement;
  const src = image.getAttribute('src') ?? '';
  if (src === '') {
    return {node: null};
  }
  return {
    node: $createImageNode({
      altText: image.getAttribute('alt') ?? '',
      src,
      width: image.width > 0 ? image.width : null,
    }),
  };
}

export class ImageNode extends DecoratorNode<VNode> {
  __src: string;
  __altText: string;
  /** Rendered width in pixels; `null` is the image's own size. */
  __width: number | null;

  static override getType(): string {
    return IMAGE_NODE_TYPE;
  }

  static override clone(node: ImageNode): ImageNode {
    return new ImageNode(node.__src, node.__altText, node.__width, node.__key);
  }

  /** Stored state is read defensively, so a damaged node still loads. */
  static override importJSON(
    serialized: SerializedLexicalNode & Record<string, unknown>,
  ): ImageNode {
    const {src, altText, width} = serialized;
    return $createImageNode({
      altText: typeof altText === 'string' ? altText : '',
      src: typeof src === 'string' ? src : '',
      width: typeof width === 'number' && width > 0 ? width : null,
    }).updateFromJSON(serialized);
  }

  /** Pasted HTML carrying an `<img>` becomes an image rather than nothing. */
  static override importDOM(): DOMConversionMap {
    return {img: () => ({conversion: $convertImageElement, priority: 0})};
  }

  constructor(
    src: string,
    altText: string,
    width: number | null = null,
    key?: NodeKey,
  ) {
    super(key);
    this.__src = src;
    this.__altText = altText;
    this.__width = width;
  }

  override exportJSON(): SerializedImageNode {
    const latest = this.getLatest();
    return {
      ...super.exportJSON(),
      altText: latest.__altText,
      src: latest.__src,
      width: latest.__width,
    };
  }

  override exportDOM(): DOMExportOutput {
    const element = document.createElement('img');
    element.setAttribute('src', this.__src);
    element.setAttribute('alt', this.__altText);
    if (this.__width !== null) {
      element.setAttribute('width', String(Math.round(this.__width)));
    }
    return {element};
  }

  override createDOM(_config: EditorConfig): HTMLElement {
    const element = document.createElement('span');
    element.className = 'rich-text-story-image-host';
    return element;
  }

  override updateDOM(): false {
    return false;
  }

  getSrc(): string {
    return this.getLatest().__src;
  }

  getAltText(): string {
    return this.getLatest().__altText;
  }

  getWidth(): number | null {
    return this.getLatest().__width;
  }

  setWidth(width: number | null): this {
    const writable = this.getWritable();
    writable.__width = width;
    return writable;
  }

  setAltText(altText: string): this {
    const writable = this.getWritable();
    writable.__altText = altText;
    return writable;
  }

  /**
   * No text content, as the Lexical playground's image node has none: a data
   * URL is kilobytes long, and the character counter and every plain-text copy
   * would carry it. The consequence is that an image is absent from the
   * Markdown export, which the playground says where the Markdown is read.
   */

  override decorate(editor: LexicalEditor): VNode {
    return h(StoryImage, {
      editor, nodeKey: this.getKey(), src: this.__src, altText: this.__altText, width: this.__width,
    });
  }
}

export function $createImageNode({
  src,
  altText,
  width = null,
}: ImagePayload): ImageNode {
  return new ImageNode(src, altText, width);
}

export function $isImageNode(
  node: LexicalNode | null | undefined,
): node is ImageNode {
  return node instanceof ImageNode;
}


export const INSERT_IMAGE_COMMAND: LexicalCommand<ImagePayload> = createCommand(
  'INSERT_IMAGE_COMMAND',
);

/** Reads the image files out of a paste or a drop, as data URLs. */
function readImageFiles(files: FileList): Promise<ReadonlyArray<ImagePayload>> {
  const images = [...files].filter(file => file.type.startsWith('image/'));
  return Promise.all(
    images.map(
      file =>
        new Promise<ImagePayload>(resolve => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              // A dropped file carries no alt text; its name is the honest
              // placeholder, and the person can say better in the dialog.
              altText: file.name,
              src: typeof reader.result === 'string' ? reader.result : '',
            });
          reader.onerror = () => resolve({altText: file.name, src: ''});
          reader.readAsDataURL(file);
        }),
    ),
  );
}

function hasImageFiles(files: FileList): boolean {
  return [...files].some(file => file.type.startsWith('image/'));
}

/**
 * The document position a pointer event is over, as a DOM range. Lexical's
 * own drop handling does this with `@lexical/clipboard`'s `caretFromPoint`,
 * which is not a Storybook dependency; the two browser APIs it wraps are
 * right here.
 */
function rangeFromPoint(x: number, y: number): Range | null {
  const withCaretPosition = document as Document & {
    caretPositionFromPoint?: (
      x: number,
      y: number,
    ) => {offsetNode: Node; offset: number} | null;
  };
  const position = withCaretPosition.caretPositionFromPoint?.(x, y);
  if (position != null) {
    const range = document.createRange();
    range.setStart(position.offsetNode, position.offset);
    range.collapse(true);
    return range;
  }
  const withCaretRange = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  return withCaretRange.caretRangeFromPoint?.(x, y) ?? null;
}

/**
 * Inserts the image files of a paste or a drop. A drop names the point it
 * landed on: this handler consumes `DROP_COMMAND` ahead of the rich-text
 * handler that would have moved the selection there, so it has to move the
 * selection itself, or the image arrives wherever the caret already was.
 */
function insertFiles(
  editor: LexicalEditor,
  files: FileList,
  point?: {readonly x: number; readonly y: number},
): void {
  void readImageFiles(files).then(payloads => {
    const usable = payloads.filter(payload => payload.src !== '');
    if (usable.length === 0 || !editor.getRootElement() || !editor.isEditable()) {
      return;
    }
    const range = point ? rangeFromPoint(point.x, point.y) : null;
    if (range !== null) {
      editor.update(() => {
        // A point inside a decorator — the image already in the document, a
        // Markdown plugin node — resolves to no Lexical position at all, and
        // `applyDOMRange` then leaves the fresh selection at the root's
        // offset 0, dropping the file at the top of the document. Land
        // beside the decorator instead, as Lexical's own drop handler does.
        const nearest = $getNearestNodeFromDOMNode(range.startContainer);
        if ($isDecoratorNode(nearest)) {
          const after = nearest.getIndexWithinParent() + 1;
          nearest.getParentOrThrow().select(after, after);
          return;
        }
        const selection = $createRangeSelection();
        selection.applyDOMRange(range);
        $setSelection(selection);
      });
    }
    for (const payload of usable) {
      editor.dispatchCommand(INSERT_IMAGE_COMMAND, payload);
    }
  });
}


export function registerStoryImages(editor: LexicalEditor) {
  const insert = editor.registerCommand(INSERT_IMAGE_COMMAND, payload => {
    if (!editor.isEditable()) return false;
    const image = $createImageNode(payload);
    $insertNodes([image]);
    if ($isRootOrShadowRoot(image.getParentOrThrow())) {
      const paragraph = $createParagraphNode();
      image.replace(paragraph);
      paragraph.append(image);
      paragraph.selectEnd();
    }
    return true;
  }, COMMAND_PRIORITY_EDITOR);
  const drop = editor.registerCommand(DROP_COMMAND, event => {
    const files = event.dataTransfer?.files;
    if (!editor.isEditable() || !files || !hasImageFiles(files)) return false;
    event.preventDefault();
    insertFiles(editor, files, {x: event.clientX, y: event.clientY});
    return true;
  }, COMMAND_PRIORITY_LOW);
  const paste = editor.registerCommand(PASTE_COMMAND, event => {
    const files = event instanceof ClipboardEvent ? event.clipboardData?.files : undefined;
    if (!editor.isEditable() || !files || !hasImageFiles(files)) return false;
    event.preventDefault();
    insertFiles(editor, files);
    return true;
  }, COMMAND_PRIORITY_LOW);
  return () => {paste(); drop(); insert();};
}
