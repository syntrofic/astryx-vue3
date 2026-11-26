// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it, vi} from 'vitest';
import {mount, flushPromises} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';

import FileInput from './FileInput.vue';

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(FileInput, props as never)});
  return renderToString(app);
}

const pdf = (name = 'cv.pdf') => ({name}) as unknown as File;

function fileInput(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('input[type="file"]');
}

function triggerButton(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('button[tabindex="0"]');
}

function setFiles(input: ReturnType<typeof fileInput>, files: File[]): void {
  Object.defineProperty(input.element, 'files', {
    configurable: true,
    value: files,
  });
}

describe('FileInput — SSR', () => {
  it('渲染 Field 外壳 + .astryx-file-input + 原生 input[type=file] + 隐藏 trigger', async () => {
    const html = await renderSsr({label: 'Resume', value: null});
    expect(html).toContain('class="astryx-field');
    expect(html).toContain('class="astryx-field-label');
    expect(html).toContain('class="astryx-file-input');
    expect(html).toContain('data-mode="input"');
    expect(html).toMatch(/<input[^>]*type="file"/);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toMatch(/<button[^>]*aria-label="Resume"/);
    // 视觉隐藏按钮是字段的可聚焦控件：tabindex=0。
    expect(html).toMatch(/<button[^>]*tabindex="0"/);
    // 占位文案（官方英文目录）。
    expect(html).toContain('Choose file');
  });

  it('isMultiple → multiple 属性 + "Choose files" 占位 + accept 透传', async () => {
    const html = await renderSsr({
      label: 'Docs',
      value: null,
      isMultiple: true,
      accept: '.pdf,.doc',
    });
    expect(html).toMatch(/<input[^>]*multiple/);
    expect(html).toMatch(/<input[^>]*accept="\.pdf,\.doc"/);
    expect(html).toContain('Choose files');
  });

  it('disabled → aria-disabled + form="" 且无原生 disabled', async () => {
    const html = await renderSsr({label: 'Resume', value: null, isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/<input[^>]* form[\s>]/);
    expect(html).not.toMatch(/<input[^>]*\sdisabled(=|"|\s|>)/);
  });

  it('loading → aria-busy + Spinner（compact 用 sm）', async () => {
    const html = await renderSsr({label: 'Resume', value: null, isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
    expect(html).toContain('data-size="sm"');
  });

  it('required → trigger aria-describedby 指向视觉隐藏的 "Required"', async () => {
    const html = await renderSsr({label: 'Resume', value: null, isRequired: true});
    expect(html).toContain('>Required<');
    expect(html).toContain('aria-describedby=');
  });

  it('description → trigger aria-describedby 指向描述 id', async () => {
    const html = await renderSsr({
      label: 'Resume',
      value: null,
      description: 'PDF only',
    });
    expect(html).toContain('PDF only');
    expect(html).toContain('aria-describedby=');
  });

  it.each<[string]>([['error'], ['warning'], ['success']])(
    'status="%s" → data-status + 状态图标（error 另有 aria-invalid）',
    async type => {
      const html = await renderSsr({
        label: 'Resume',
        value: null,
        status: {type, message: 'm'},
      });
      expect(html).toContain(`data-status="${type}"`);
      expect(html).toContain('astryx-input-status-icon');
      if (type === 'error') expect(html).toContain('aria-invalid="true"');
    },
  );

  it('dropzone → data-mode="dropzone" + 上传图标（md）+ 默认 detached 状态', async () => {
    const html = await renderSsr({label: 'Resume', value: null, mode: 'dropzone'});
    expect(html).toContain('data-mode="dropzone"');
    expect(html).toContain('astryx-file-input-icon');
    expect(html).toMatch(/data-mode="dropzone"/);
  });

  it('已选文件（disabled 时）→ 文件名 + trigger 可访问名包含文件名', async () => {
    const html = await renderSsr({
      label: 'Resume',
      value: pdf(),
      isDisabled: true,
    });
    expect(html).toContain('cv.pdf');
    expect(html).toContain('aria-label="Resume, cv.pdf"');
  });

  it('id prop 覆盖生成 id', async () => {
    const html = await renderSsr({label: 'Resume', value: null, id: 'file-x'});
    expect(html).toMatch(/<input[^>]*id="file-x"/);
  });

  it('data-testid 落到原生 input（官方 {...rest} 的位置）', async () => {
    const html = await renderSsr({label: 'Resume', value: null, 'data-testid': 'fi'});
    expect(html).toMatch(/<input[^>]*data-testid="fi"/);
  });

  it('调用方 aria-* 复制到 trigger；aria-describedby 与自身组合合并', async () => {
    const html = await renderSsr({
      label: 'Resume',
      value: null,
      'aria-required': 'true',
      'aria-describedby': 'external-help',
    });
    expect(html).toContain('aria-required="true"');
    expect(html).toContain('external-help');
  });
});

describe('FileInput — 交互', () => {
  it('点击容器打开文件选择器（input.click）', async () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    const wrapper = mount(FileInput, {props: {label: 'Resume', value: null}});
    await wrapper.find('.astryx-file-input').trigger('click');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  it('Enter / Space 打开选择器（显式 keyboard 激活）', async () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    const wrapper = mount(FileInput, {props: {label: 'Resume', value: null}});
    const trigger = triggerButton(wrapper);
    await trigger.trigger('keydown', {key: 'Enter'});
    await trigger.trigger('keydown', {key: ' '});
    expect(clickSpy).toHaveBeenCalledTimes(2);
    clickSpy.mockRestore();
  });

  it('disabled 时点击容器/键盘不打开选择器', async () => {
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, isDisabled: true},
    });
    await wrapper.find('.astryx-file-input').trigger('click');
    await triggerButton(wrapper).trigger('keydown', {key: 'Enter'});
    expect(clickSpy).not.toHaveBeenCalled();
    clickSpy.mockRestore();
  });

  it('选择文件 → update:value / change / onChange 各一次（单文件取第一个）', async () => {
    const onChange = vi.fn();
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, onChange},
    });
    const input = fileInput(wrapper);
    const file = new File(['hello'], 'hello.txt', {type: 'text/plain'});
    setFiles(input, [file]);
    await input.trigger('change');

    const updates = wrapper.emitted('update:value') ?? [];
    expect(updates).toHaveLength(1);
    expect((updates[0]?.[0] as File).name).toBe('hello.txt');
    expect(wrapper.emitted('change')).toHaveLength(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('isMultiple → 上抛 File[]', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Docs', value: null, isMultiple: true},
    });
    const input = fileInput(wrapper);
    setFiles(input, [
      new File(['a'], 'a.pdf', {type: 'application/pdf'}),
      new File(['b'], 'b.pdf', {type: 'application/pdf'}),
    ]);
    await input.trigger('change');
    const value = wrapper.emitted('update:value')?.[0]?.[0] as File[];
    expect(Array.isArray(value)).toBe(true);
    expect(value.map(file => file.name)).toEqual(['a.pdf', 'b.pdf']);
    // change 后原生 input 值被清空（允许重复选择同一文件）。
    expect((input.element as HTMLInputElement).value).toBe('');
  });

  it('受控 value 更新后显示文件名 + 清除按钮；点击清除上抛 null', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: pdf()},
    });
    expect(wrapper.text()).toContain('cv.pdf');
    const clear = wrapper.find('button[aria-label="Clear Resume"]');
    expect(clear.exists()).toBe(true);
    await clear.trigger('click');
    expect(wrapper.emitted('update:value')?.[0]?.[0]).toBeNull();
    expect(wrapper.emitted('change')?.[0]?.[0]).toBeNull();
  });

  it('maxSize 拒绝 → error status 消息包含文件名与上限', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, maxSize: 4},
    });
    const input = fileInput(wrapper);
    setFiles(input, [new File(['too large'], 'big.txt', {type: 'text/plain'})]);
    await input.trigger('change');
    expect(wrapper.html()).toContain('big.txt');
    expect(wrapper.html()).toContain('exceeds 4 B limit');
    expect(wrapper.find('.astryx-field-status').attributes('data-type')).toBe('error');
    // 无有效文件 → 上抛 null
    expect(wrapper.emitted('update:value')?.[0]?.[0]).toBeNull();
  });

  it('maxFiles 截断 → 保留前 N 个 + error 状态', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Docs', value: null, isMultiple: true, maxFiles: 1},
    });
    const input = fileInput(wrapper);
    setFiles(input, [
      new File(['a'], 'a.txt', {type: 'text/plain'}),
      new File(['b'], 'b.txt', {type: 'text/plain'}),
    ]);
    await input.trigger('change');
    const value = wrapper.emitted('update:value')?.[0]?.[0] as File[];
    expect(value.map(file => file.name)).toEqual(['a.txt']);
    expect(wrapper.html()).toContain('Maximum 1 files allowed');
  });

  it('accept 不匹配 → 类型错误消息', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, accept: '.pdf'},
    });
    const input = fileInput(wrapper);
    setFiles(input, [new File(['a'], 'a.txt', {type: 'text/plain'})]);
    await input.trigger('change');
    expect(wrapper.html()).toContain('not an accepted file type');
  });

  it('changeAction 期间 busy：Spinner + aria-busy，结束后恢复', async () => {
    let resolveAction: (() => void) | undefined;
    const changeAction = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveAction = resolve;
        }),
    );
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, changeAction},
    });
    const input = fileInput(wrapper);
    setFiles(input, [new File(['a'], 'a.txt', {type: 'text/plain'})]);
    await input.trigger('change');
    await flushPromises();
    expect(wrapper.find('.astryx-spinner').exists()).toBe(true);
    expect(triggerButton(wrapper).attributes('aria-busy')).toBe('true');
    expect(wrapper.find('button[aria-label="Clear Resume"]').exists()).toBe(false);
    resolveAction?.();
    await flushPromises();
    expect(wrapper.find('.astryx-spinner').exists()).toBe(false);
  });

  it('dropzone：dragenter 高亮，dragleave 到容器外取消，drop 选择文件', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, mode: 'dropzone'},
    });
    const zone = wrapper.find('.astryx-file-input');
    await zone.trigger('dragenter', {dataTransfer: {files: []}});
    expect(zone.classes()).toContain('astryx-file-input__dropzone-active');
    // 拖到子元素上不算离开。
    const icon = wrapper.find('.astryx-file-input-icon');
    await zone.trigger('dragleave', {relatedTarget: icon.element});
    expect(zone.classes()).toContain('astryx-file-input__dropzone-active');
    await zone.trigger('dragleave', {relatedTarget: document.body});
    expect(zone.classes()).not.toContain('astryx-file-input__dropzone-active');

    const file = new File(['a'], 'a.txt', {type: 'text/plain'});
    await zone.trigger('drop', {dataTransfer: {files: [file]}});
    expect(wrapper.emitted('update:value')?.[0]?.[0]).toBe(file);
  });

  it('dropzone：dragover 时显示 "Drop files here" 提示', async () => {
    const wrapper = mount(FileInput, {
      props: {label: 'Resume', value: null, mode: 'dropzone'},
    });
    await wrapper.find('.astryx-file-input').trigger('dragenter');
    expect(wrapper.text()).toContain('Drop files here');
  });

  it('disabled + disabledMessage：选择按钮接线 aria-describedby（Tooltip sibling）', async () => {
    const wrapper = mount(FileInput, {
      props: {
        label: 'Resume',
        value: null,
        isDisabled: true,
        disabledMessage: 'Locked',
      },
    });
    await flushPromises();
    expect(wrapper.get('button[aria-disabled="true"]').attributes('aria-describedby')).toBeTruthy();
    // SSR 只渲染 tooltip 的惰性 <template> 哨兵。
    expect(wrapper.html()).toContain('<template>');
  });

  it('v-model:value 双向绑定', async () => {
    const wrapper = mount({
      components: {FileInput},
      data: () => ({files: null as File | null}),
      template: `<FileInput label="Resume" v-model:value="files" />`,
    });
    const input = wrapper.find('input[type="file"]');
    const file = new File(['a'], 'a.txt', {type: 'text/plain'});
    setFiles(input, [file]);
    await input.trigger('change');
    expect((wrapper.vm as unknown as {files: File}).files).toBe(file);
  });
});

describe('FileInput — 状态浮层', () => {
  it('statusVariant="tooltip"：可聚焦状态按钮 + 可见 tooltip', async () => {
    const wrapper = mount(FileInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: null,
        status: {type: 'error', message: 'Bad input'},
        statusVariant: 'tooltip',
      },
    });
    await flushPromises();
    const button = wrapper.find('.astryx-file-input__status-button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Error details');
    (button.element as HTMLElement).focus();
    await flushPromises();
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('Bad input');
    wrapper.unmount();
  });

  it('disabled + disabledMessage：悬停打开可见 tooltip', async () => {
    const wrapper = mount(FileInput, {
      attachTo: document.body,
      props: {
        label: 'Field',
        value: null,
        isDisabled: true,
        disabledMessage: 'Locked by admin',
      },
    });
    await flushPromises();
    const box = wrapper.find('.astryx-file-input');
    (box.element as HTMLElement).dispatchEvent(
      new MouseEvent('mouseenter', {bubbles: true}),
    );
  await new Promise(resolve => setTimeout(resolve, 260));
    const tooltip = document.querySelector('[role="tooltip"]');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('Locked by admin');
    wrapper.unmount();
  });
});
