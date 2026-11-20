import { expect, test, type Locator, type Page } from '@playwright/test'

async function box(element: Locator) {
  const bounds = await element.boundingBox()
  expect(bounds).not.toBeNull()
  return bounds!
}

async function drag(page: Page, handle: Locator, x: number, y: number) {
  const bounds = await box(handle)
  const start = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + x, start.y + y, { steps: 10 })
  await page.mouse.up()
}

test('opens drawers at four edges, restores focus, and dismisses by dragging', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 })
  await page.goto('/?component=W.drawer')
  const panel = page.getByRole('dialog', { name: '项目详情' })
  const right = page.getByRole('button', { name: '右侧抽屉' })
  const left = page.getByRole('button', { name: '左侧抽屉' })
  const top = page.getByRole('button', { name: '顶部抽屉' })
  const bottom = page.getByRole('button', { name: '底部抽屉' })

  for (const [button, edge] of [[left, 'left'], [top, 'top'], [bottom, 'bottom']] as const) {
    await button.click()
    await expect(panel).toBeVisible()
    await expect.poll(async () => {
      const bounds = await box(panel)
      return edge === 'left' ? bounds.x : edge === 'top' ? bounds.y : 720 - bounds.y - bounds.height
    }).toBeCloseTo(0, 0)
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(button).toBeFocused()
  }

  await right.click()
  await expect.poll(async () => {
    const bounds = await box(panel)
    return bounds.x + bounds.width
  }).toBeCloseTo(640, 0)
  await panel.getByRole('combobox', { name: '发布渠道' }).click()
  await page.getByRole('option', { name: '公开品牌站' }).click()
  await expect(page.locator('.sy-select__popup')).toBeHidden()
  await expect(panel).toBeVisible()

  const handle = panel.locator('.sy-panel__handle')
  await drag(page, handle, 19, 0)
  await expect(panel).toBeVisible()
  await expect.poll(async () => (await box(panel)).x).toBeCloseTo(248, 0)
  await drag(page, handle, 158, 0)
  await expect(panel).toBeHidden()
  await expect(right).toBeFocused()
})

test('resizes sheets on either axis and keeps the parent open after closing a nested sheet', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 })
  await page.goto('/?component=W.sheet')
  const panel = page.getByRole('dialog', { name: '版本记录' })
  const bottom = page.getByRole('button', { name: '底部面板' })
  await bottom.click()
  await expect.poll(async () => (await box(panel)).height).toBeCloseTo(278.4, 0)
  await expect.poll(async () => {
    const bounds = await box(panel)
    return bounds.y + bounds.height
  }).toBeCloseTo(708, 0)
  const resize = panel.getByRole('button', { name: '调整面板大小' })
  await drag(page, resize, 0, -225)
  await expect.poll(async () => (await box(panel)).height).toBeCloseTo(487.2, 0)
  await resize.press('End')
  await expect.poll(async () => (await box(panel)).height).toBeCloseTo(696, 0)
  await resize.press('Home')
  await expect.poll(async () => (await box(panel)).height).toBeCloseTo(278.4, 0)

  const nestedTrigger = panel.getByRole('button', { name: '筛选版本', exact: true })
  await nestedTrigger.click()
  const nested = page.getByRole('dialog', { name: '筛选版本', exact: true })
  await expect(nested).toBeVisible()
  await nested.getByRole('switch', { name: '仅显示稳定版' }).click()
  await page.keyboard.press('Escape')
  await expect(nested).toBeHidden()
  await expect(panel).toBeVisible()
  await expect(nestedTrigger).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()

  await page.getByRole('button', { name: '左侧面板' }).click()
  await expect.poll(async () => (await box(panel)).width).toBeCloseTo(234.08, 0)
  await panel.getByRole('button', { name: '调整面板大小' }).press('ArrowRight')
  await expect.poll(async () => (await box(panel)).width).toBeCloseTo(338.8, 0)
  await page.setViewportSize({ width: 320, height: 620 })
  await expect.poll(async () => (await box(panel)).width).toBeCloseTo(162.8, 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('expands the toast stack, runs actions, and pauses automatic closing on hover', async ({ page }) => {
  await page.goto('/?component=W.toast')
  const toasts = page.locator('.sy-toast')
  await page.getByRole('button', { name: '保存项目', exact: true }).click()
  await page.getByRole('button', { name: '检查授权', exact: true }).click()
  await page.getByRole('button', { name: '归档项目', exact: true }).click()
  await expect(toasts).toHaveCount(3)
  const action = toasts.filter({ hasText: '项目已归档' })
  await action.hover()
  await expect(page.locator('.sy-toast[data-expanded]')).toHaveCount(3)
  await action.getByRole('button', { name: '撤销' }).click()
  await expect(action).toBeHidden()
  await expect(page.locator('.review__result')).toHaveText('已恢复项目')

  await page.getByRole('button', { name: '短时提示' }).click()
  const timed = toasts.filter({ hasText: '已保存临时版本' })
  await timed.hover()
  await page.waitForTimeout(1250)
  await expect(timed).toBeVisible()
  await page.mouse.move(3, 3)
  await expect(timed).toBeHidden({ timeout: 3800 })

  await page.getByRole('button', { name: '同步更改' }).click()
  await expect(toasts.filter({ hasText: '正在同步' })).toBeVisible()
  await expect(toasts.filter({ hasText: '同步完成' })).toBeVisible()
})

test('changes slider handles with the keyboard and pointer while keeping range and step limits', async ({ page }) => {
  await page.goto('/?component=W.slider')
  const lower = page.getByRole('slider', { name: '最小分配' })
  const upper = page.getByRole('slider', { name: '最大分配' })
  await expect(lower).toHaveAttribute('aria-valuenow', '25')
  await lower.press('ArrowRight')
  await expect(lower).toHaveAttribute('aria-valuenow', '30')
  await expect(upper).toHaveAttribute('aria-valuenow', '65')
  for (let index = 0; index < 11; index++) await lower.press('ArrowRight')
  await expect(lower).toHaveAttribute('aria-valuenow', '55')
  await expect(page.locator('.sy-slider__step')).toHaveCount(21)
  const rail = page.locator('.sy-slider')
  const bounds = await box(rail)
  await page.mouse.click(bounds.x + bounds.width * .9, bounds.y + bounds.height / 2)
  await expect(upper).toHaveAttribute('aria-valuenow', '90')

  await page.getByRole('switch', { name: '纵向' }).click()
  const vertical = page.getByRole('slider', { name: '环境照度' })
  await expect(vertical).toHaveAttribute('aria-orientation', 'vertical')
  await vertical.press('ArrowUp')
  await expect(vertical).toHaveAttribute('aria-valuenow', '50')
})

test('distinguishes meters and progress indicators and reserves space for an unknown value', async ({ page }) => {
  await page.goto('/?component=W.meter')
  const meter = page.getByRole('meter', { name: '资源存储' })
  await expect(meter).toHaveAttribute('aria-valuemax', '128')
  await page.getByRole('button', { name: '增加用量' }).click()
  await expect(meter).toHaveAttribute('aria-valuenow', '74')
  await expect(meter).toHaveAttribute('aria-valuetext', '74 GB')

  for (const [id, label] of [['W.progress-bar', '素材上传'], ['W.progress-circle', '同步进度']]) {
    await page.goto('/?component=' + id)
    const progress = page.getByRole('progressbar', { name: label })
    await expect(progress).toHaveAttribute('aria-valuenow', '62')
    const before = await box(progress)
    await page.getByRole('button', { name: '更新进度' }).click()
    await expect(progress).toHaveAttribute('aria-valuetext', '74%')
    const pending = page.getByRole('switch', { name: '进度未知' })
    await pending.click()
    await expect(progress).not.toHaveAttribute('aria-valuenow')
    const after = await box(progress)
    expect(after.height).toBe(before.height)
    expect(after.width).toBe(before.width)
    await pending.click()
    await expect(progress).toHaveAttribute('aria-valuenow', '74')
  }
})

test('shows avatar overflow counts, keyboard labels and semantic heading levels', async ({ page }) => {
  await page.goto('/?component=W.avatar-group')
  const group = page.getByRole('group', { name: '品牌协作者' })
  await expect(group.getByRole('img')).toHaveCount(5)
  await expect(group.getByRole('img', { name: '另有 2 位协作者' })).toBeVisible()
  await expect(group.getByRole('img', { name: '江时' })).toHaveCount(0)
  await page.getByRole('switch', { name: '展开协作者' }).click()
  await expect(group.getByRole('img')).toHaveCount(6)
  await expect(group.getByRole('img', { name: '江时' })).toBeVisible()

  await page.goto('/?component=W.kbd')
  await expect(page.locator('kbd .sy-visually-hidden').first()).toHaveText('Command 加 K')
  await expect(page.locator('kbd abbr[title="Escape"]')).toHaveText('Esc')

  await page.goto('/?component=W.typography')
  await expect(page.getByRole('heading', { name: '品牌资源库', level: 2 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '文件与授权', level: 3 })).toBeVisible()
  await expect(page.locator('article code')).toHaveText('assets/brand')
})

test('tracks scroll edges and clears cues when the content no longer overflows', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('/?component=W.scroll-shadow')
  const edges = page.locator('.sy-scroll-shadow__edge[data-visible]')
  const edge = (name: string) => page.locator(`.sy-scroll-shadow__edge[data-edge="${name}"]`)
  const viewport = page.getByRole('region', { name: '版本更新' })
  await expect(viewport).toHaveAttribute('tabindex', '0')
  await expect(edges).toHaveCount(1)
  await expect(edges).toHaveAttribute('data-edge', 'bottom')
  await viewport.press('End')
  await expect(edge('top')).toHaveAttribute('data-visible')
  await expect(edge('bottom')).not.toHaveAttribute('data-visible')
  await page.getByRole('switch', { name: '仅看最近' }).click()
  await expect(edges).toHaveCount(0)
  await expect(viewport).not.toHaveAttribute('tabindex')

  await page.getByRole('switch', { name: '横向' }).click()
  const horizontal = page.getByRole('region', { name: '资料分类' })
  await expect(horizontal).toHaveAttribute('tabindex', '0')
  await expect(edges).toHaveCount(1)
  await expect(edges).toHaveAttribute('data-edge', 'end')
  await horizontal.evaluate(element => { element.scrollLeft = element.scrollWidth })
  await expect(edge('start')).toHaveAttribute('data-visible')
  await expect(edge('end')).not.toHaveAttribute('data-visible')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
