// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file BreadcrumbItem.test.ts — SSR 分支 + 自动当前项 + menu 交互用例。 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Breadcrumbs from './Breadcrumbs.vue';
import BreadcrumbItem from './BreadcrumbItem.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

async function ssr(component: unknown, props: Record<string, unknown>, slots?: Record<string, unknown>) {
  return renderToString(
    createSSRApp({
      render: () => h(component as never, props as never, slots as never),
    }),
  );
}

describe('BreadcrumbItem SSR', () => {
  it('默认：li + 前导分隔符 + 纯文本强调 span（无 aria-current）', async () => {
    const html = await ssr(BreadcrumbItem, {}, {default: () => 'Plain'});
    expect(html).toContain('<li class="astryx-breadcrumb-item');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain(
      '<span class="astryx-breadcrumb-item__separator-glyph">/</span>',
    );
    expect(html).toContain('astryx-breadcrumb-item__content');
    expect(html).not.toContain('aria-current="page"');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('<button');
  });

  it('isCurrent：span + aria-current="page"', async () => {
    const html = await ssr(BreadcrumbItem, {isCurrent: true}, {default: () => 'My Project'});
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('astryx-breadcrumb-item__content--strong');
    expect(html).toContain('My Project');
  });

  it('isCurrent=false 不渲染 aria-current（且退出自动检测）', async () => {
    const html = await ssr(BreadcrumbItem, {isCurrent: false}, {default: () => 'X'});
    expect(html).not.toContain('aria-current="page"');
  });

  it('href：<a href>；自定义 as 仍渲染 a', async () => {
    const a = await ssr(BreadcrumbItem, {href: '/projects'}, {default: () => 'Projects'});
    expect(a).toContain('<a ');
    expect(a).toContain('href="/projects"');
    expect(a).toContain('astryx-breadcrumb-item__link');
    const asA = await ssr(BreadcrumbItem, {href: '/x', as: 'a'}, {default: () => 'X'});
    expect(asA).toContain('href="/x"');
  });

  it('startIcon：图标包裹层 + 内容', async () => {
    const html = await ssr(BreadcrumbItem, {href: '/', startIcon: '★'}, {default: () => 'Home'});
    expect(html).toContain('astryx-breadcrumb-item__icon');
    expect(html).toContain('★');
    expect(html).toContain('Home');
  });

  it('menu：链接样式触发器 aria-haspopup/expanded/controls + chevron + 关闭态 template 哨兵', async () => {
    const html = await ssr(BreadcrumbItem, {menu: [{label: 'Profile'}]}, {default: () => 'Account'});
    expect(html).toContain('astryx-breadcrumb-item-menu-trigger');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls=');
    expect(html).toContain('astryx-icon');
    expect(html).toContain('<template></template>');
    expect(html).not.toContain('role="menu"');
  });

  it('menu + isCurrent：触发器同时带 aria-current="page"', async () => {
    const html = await ssr(
      BreadcrumbItem,
      {isCurrent: true, menu: [{label: 'Profile'}]},
      {default: () => 'Account'},
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-haspopup="menu"');
  });
});

describe('BreadcrumbItem 行为', () => {
  it('onClick 分支渲染 <button type=button> 并触发回调', async () => {
    const onClick = vi.fn();
    const wrapper = mount(BreadcrumbItem, {
      props: {onClick},
      slots: {default: () => 'Clickable'},
    });
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('type')).toBe('button');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('href 分支点击触发 onClick（导航由浏览器负责）', async () => {
    const onClick = vi.fn();
    const wrapper = mount(BreadcrumbItem, {
      props: {href: '/x', onClick},
      slots: {default: () => 'X'},
    });
    await wrapper.find('a').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('menu：点击打开 role=menu，行渲染数据项，Escape 关闭', async () => {
    const wrapper = mount(BreadcrumbItem, {
      props: {menu: [{label: 'Profile'}, {label: 'Settings'}]},
      slots: {default: () => 'Account'},
      attachTo: document.body,
    });
    const trigger = wrapper.find('button[aria-haspopup="menu"]');
    expect(trigger.exists()).toBe(true);
    expect(trigger.attributes('aria-expanded')).toBe('false');

    await trigger.trigger('click');
    await nextTick();
    await nextTick();

    const menu = document.body.querySelector('[role="menu"]');
    expect(menu).toBeTruthy();
    expect(trigger.attributes('aria-expanded')).toBe('true');
    const rows = menu!.querySelectorAll('[role="menuitem"]');
    expect(rows.length).toBe(2);
    expect(menu!.textContent).toContain('Profile');

    // 打开后焦点落到第一行。
    await vi.waitFor(() => expect(document.activeElement).toBe(rows[0]));

    rows[0]?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    wrapper.unmount();
  });

  it('menu：点击行触发菜单关闭', async () => {
    const wrapper = mount(BreadcrumbItem, {
      props: {menu: [{label: 'Profile'}]},
      slots: {default: () => 'Account'},
      attachTo: document.body,
    });
    await wrapper.find('button[aria-haspopup="menu"]').trigger('click');
    await nextTick();
    await nextTick();
    const row = document.body.querySelector('[role="menuitem"]') as HTMLElement;
    expect(row).toBeTruthy();
    row.click();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    wrapper.unmount();
  });

  it('menu 数据模式：section（role=group + 标题）/ divider / 子菜单行', async () => {
    const wrapper = mount(BreadcrumbItem, {
      props: {
        menu: [
          {
            type: 'section',
            title: 'Account',
            items: [{label: 'Profile'}, {items: [{label: 'Nested'}], label: 'More'}],
          },
          {type: 'divider'},
          {label: 'Sign out'},
        ],
      },
      slots: {default: () => 'Account'},
      attachTo: document.body,
    });
    await wrapper.find('button[aria-haspopup="menu"]').trigger('click');
    await nextTick();
    await nextTick();
    const menu = document.body.querySelector('[role="menu"]')!;
    expect(menu).toBeTruthy();
    const group = menu.querySelector('[role="group"]');
    expect(group).toBeTruthy();
    expect(group!.getAttribute('aria-label')).toBe('Account');
    // section 标题是 aria-hidden 的独立行。
    expect(group!.querySelector('[aria-hidden="true"]')?.textContent).toBe('Account');
    expect(menu.querySelectorAll('[role="separator"]').length).toBe(1);
    const rows = menu.querySelectorAll('[role="menuitem"]');
    expect(rows.length).toBe(3);
    // 子菜单行：aria-haspopup=menu（flyout 关闭态不渲染嵌套项，与官方一致）。
    const submenuRow = Array.from(rows).find(row => row.getAttribute('aria-haspopup') === 'menu');
    expect(submenuRow).toBeTruthy();
    wrapper.unmount();
  });

  it('menu：Escape 关闭后焦点回到触发器', async () => {
    const wrapper = mount(BreadcrumbItem, {
      props: {menu: [{label: 'Profile'}]},
      slots: {default: () => 'Account'},
      attachTo: document.body,
    });
    const trigger = wrapper.find('button[aria-haspopup="menu"]');
    await trigger.trigger('click');
    await nextTick();
    await nextTick();
    const menu = document.body.querySelector('[role="menu"]')!;
    const item = menu.querySelector('[role="menuitem"]');
    await vi.waitFor(() => expect(document.activeElement).toBe(item));
    item?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger.element));
    wrapper.unmount();
  });

  it('menu + href：menu 优先（href 不渲染到触发器）', async () => {
    const wrapper = mount(BreadcrumbItem, {
      props: {menu: [{label: 'Profile'}], href: '/ignored'},
      slots: {default: () => 'Account'},
    });
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.find('button[aria-haspopup="menu"]').exists()).toBe(true);
    wrapper.unmount();
  });
});

describe('BreadcrumbItem 自动当前项', () => {
  it('最后一项（无显式 isCurrent）内容元素获得 aria-current="page"', async () => {
    const wrapper = mount(Breadcrumbs, {
      slots: {
        default: () => [
          h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'}),
          h(BreadcrumbItem, {href: '/p'}, {default: () => 'Projects'}),
          h(BreadcrumbItem, null, {default: () => 'My Project'}),
        ],
      },
    });
    const lis = wrapper.findAll('li');
    expect(lis.length).toBe(3);
    expect(lis[0]!.find('[aria-current="page"]').exists()).toBe(false);
    expect(lis[1]!.find('[aria-current="page"]').exists()).toBe(false);
    expect(lis[2]!.find('[aria-current="page"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('显式 isCurrent 存在时不再自动标记最后一项', async () => {
    const wrapper = mount(Breadcrumbs, {
      slots: {
        default: () => [
          h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'}),
          h(BreadcrumbItem, {isCurrent: true}, {default: () => 'Current'}),
          h(BreadcrumbItem, null, {default: () => 'Last'}),
        ],
      },
    });
    const lis = wrapper.findAll('li');
    expect(lis[1]!.find('[aria-current="page"]').exists()).toBe(true);
    expect(lis[2]!.find('[aria-current="page"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('isCurrent=false 的最后一项退出自动检测', async () => {
    const wrapper = mount(Breadcrumbs, {
      slots: {
        default: () => [
          h(BreadcrumbItem, {href: '/'}, {default: () => 'Home'}),
          h(BreadcrumbItem, {isCurrent: false}, {default: () => 'Last'}),
        ],
      },
    });
    expect(wrapper.find('[aria-current="page"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('动态新增尾项后自动标记迁移到新尾项', async () => {
    const items = ref(['Home', 'Page']);
    const Host = {
      components: {Breadcrumbs, BreadcrumbItem},
      setup() {
        return () =>
          h(Breadcrumbs, null, {
            default: () =>
              items.value.map((label, index) =>
                h(BreadcrumbItem, {href: index === 0 ? '/' : undefined}, {default: () => label}),
              ),
          });
      },
    };
    const wrapper = mount(Host, {attachTo: document.body});
    expect(wrapper.findAll('li')[1]!.find('[aria-current="page"]').exists()).toBe(true);
    items.value = ['Home', 'Page', 'Deep'];
    await nextTick();
    await nextTick();
    const lis = wrapper.findAll('li');
    expect(lis[1]!.find('[aria-current="page"]').exists()).toBe(false);
    expect(lis[2]!.find('[aria-current="page"]').exists()).toBe(true);
    wrapper.unmount();
  });
});
