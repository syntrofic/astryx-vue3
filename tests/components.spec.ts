import { expect, test } from '@playwright/test'
import { reviewHref, reviewItems } from '../preview/review-catalog'

test('opens each component example from its own responsive review URL', async ({ page }) => {
  test.setTimeout(Math.max(40_000, reviewItems.length * 1_000))
  const errors: string[] = []
  page.on('pageerror', error => errors.push(`${new URL(page.url()).search}: ${error.message}`))
  await page.setViewportSize({ width: 320, height: 680 })
  const contentReady: Record<string, string> = {
    'WP.rich-text-editor': '.sy-rich-text__editable[contenteditable="true"]',
    'WP.markdown': '.sy-markdown h2',
    'WP.code-block': '.sy-code-block pre code',
  }
  for (const [id, label] of reviewItems) {
    await page.goto('/' + reviewHref(id))
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible()
    const sample = page.getByRole('region', { name: '组件示例' })
    await expect(sample).not.toBeEmpty()
    if (contentReady[id]) await expect(sample.locator(contentReady[id]).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBe(320)
  }
  expect(errors).toEqual([])
})

test('uses native labels, validates grouped controls, submits values and resets them', async ({ page }) => {
  await page.goto('/?component=W.form')
  const name = page.getByRole('textbox', { name: '项目名称' })
  const design = page.getByRole('checkbox', { name: '设计更新' })
  const product = page.getByRole('checkbox', { name: '产品公告' })
  const team = page.getByRole('radio', { name: '团队可见' })
  const personal = page.getByRole('radio', { name: '仅自己' })
  const textarea = page.getByRole('textbox', { name: '项目备注' })
  await page.locator('label').filter({ hasText: '项目名称' }).click()
  await expect(name).toBeFocused()
  await expect(name).toHaveAccessibleDescription('用于团队列表。')

  await name.fill('')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription('用于团队列表。 请输入项目名称。')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(name).toBeFocused()
  await name.fill('资源整理')

  const height = (await textarea.boundingBox())!.height
  await textarea.fill('品牌手册\n内容规范\n授权字体\n发布素材')
  expect((await textarea.boundingBox())!.height).toBeGreaterThan(height)

  await design.uncheck()
  expect(await design.evaluate(input => (input as HTMLInputElement).validity.customError)).toBe(true)
  await product.check()
  expect(await design.evaluate(input => (input as HTMLInputElement).validity.valid)).toBe(true)
  await team.focus()
  await team.press('ArrowRight')
  await expect(personal).toBeChecked()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('资源整理 · 产品 · 仅自己')).toBeVisible()

  await page.getByRole('button', { name: '重置' }).click()
  await expect(name).toHaveValue('品牌资源库')
  await expect(textarea).toHaveValue('')
  await expect(design).toBeChecked()
  await expect(product).not.toBeChecked()
  await expect(team).toBeChecked()
  await expect(page.getByText('资源整理 · 产品 · 仅自己')).toHaveCount(0)
})

test('moves tabs manually and reveals tooltips by keyboard', async ({ page }) => {
  await page.goto('/?component=W.tabs')
  const overview = page.getByRole('tab', { name: '概况' })
  const files = page.getByRole('tab', { name: '文件' })
  await overview.focus()
  await expect(overview).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowRight')
  await expect(files).toBeFocused()
  await expect(overview).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(files).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel', { name: '文件' })).toBeVisible()
  await expect(page.getByRole('tabpanel', { name: '概况' })).toBeHidden()
  await page.keyboard.press('ArrowRight')
  await expect(overview).toBeFocused()

  await page.goto('/?component=W.tooltip')
  const trigger = page.getByRole('button', { name: '归档说明' })
  await trigger.focus()
  await expect(page.locator('.sy-tooltip')).toBeVisible()
  await expect(trigger).toHaveAccessibleDescription('保留历史记录，可在归档中恢复。')
  await page.keyboard.press('Escape')
  await expect(page.locator('.sy-tooltip')).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('supports multi-select and clears without moving the trigger', async ({ page }) => {
  await page.goto('/?component=W.select')
  const select = page.getByRole('combobox', { name: '浏览分类' })
  const before = await select.boundingBox()
  await select.press('ArrowDown')
  const menu = page.getByRole('listbox')
  const design = menu.getByRole('option', { name: '设计', exact: true })
  const product = menu.getByRole('option', { name: '产品', exact: true })
  await expect(design).toBeFocused()
  await expect(design).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowDown')
  await expect(product).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(product).toHaveAttribute('aria-selected', 'true')
  await expect(design).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Escape')
  await expect(select).toBeFocused()
  await expect(select).toContainText('产品')
  await page.getByRole('button', { name: '查询' }).click()
  await expect(page.getByText('已查询：设计、产品')).toBeVisible()
  await page.getByRole('button', { name: '清除分类' }).click()
  await expect(select).toBeFocused()
  await expect(select).toContainText('选择分类')
  expect(await select.boundingBox()).toEqual(before)
  await page.getByRole('button', { name: '重置' }).click()
  await expect(select).toContainText('设计')
})

test('virtualizes large tables while preserving edited rows, focus and selection', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/?component=W.table')
  await page.getByRole('checkbox', { name: '查看 2,000 行' }).check()
  const region = page.getByRole('region', { name: '文件列表' })
  const table = page.getByRole('table', { name: '文件列表' })
  await expect(table).toHaveAttribute('aria-rowcount', '2001')
  expect(await table.locator('tbody tr[data-index]').count()).toBeLessThan(30)
  const checkCell = table.locator('tbody tr[data-index="0"] > td').first()
  expect((await checkCell.boundingBox())?.width).toBeGreaterThanOrEqual(44)
  await page.getByRole('checkbox', { name: '选择设计文件 1', exact: true }).check()
  const editor = page.getByRole('textbox', { name: '编辑第一行文件名' })
  await editor.fill('新文件名')
  await editor.focus()
  await region.hover()
  await page.mouse.wheel(0, 35_000)
  await expect.poll(async () => table.locator('tbody tr[data-index]').evaluateAll(elements =>
    Math.max(...elements.map(el => Number(el.getAttribute('data-index')))),
  )).toBeGreaterThan(200)
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue('新文件名')
  expect(await table.locator('tbody tr[data-index]').count()).toBeLessThan(30)

  await region.evaluate(el => { el.scrollTop = 0 })
  await expect(page.getByRole('checkbox', { name: '选择设计文件 1', exact: true })).toBeChecked()
  await expect(table.getByRole('columnheader', { name: '负责人' })).toBeVisible()
  expect(errors).toEqual([])
})
