/** 全新浏览器上下文，不接触玩家真实存档。 */
const { journey, expectDate } = require('./career-journey.cjs')
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const target = process.env.GAME_URL

function smallTargets() {
  const selector = 'button, a[href], input, [role=button], select, summary, textarea'
  const small = []
  for (const control of document.querySelectorAll(selector)) {
    const checkbox = control.matches('input[type=checkbox], input[type=radio]')
    const target = checkbox ? control.closest('label') || control : control
    const { width, height } = target.getBoundingClientRect()
    if (width && height && (width < 44 || height < 44)) {
      small.push([control.tagName, control.type, Math.round(width), Math.round(height)])
    }
  }
  return small
}

async function inspect(page, width, route) {
  await page.waitForFunction(() => document.body.innerText.length > 20)
  await page.evaluate(() => document.fonts.ready)
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    content: document.body.innerText.length,
  }))
  assert.equal(layout.overflow, 0, route + ' 横向滚动 ' + layout.overflow)
  assert.deepEqual(await page.evaluate(smallTargets), [], route + ' 存在小于 44px 的触控目标')
  assert.ok(layout.content > 20, route + ' 页面为空')
  if (process.env.SCREENSHOTS && ['office', 'game', 'schedule'].includes(route)) {
    const file = path.join(process.env.SCREENSHOTS, width + '-' + route + '.png')
    await page.screenshot({ path: file, fullPage: true })
  }
}

async function walk(browser, width, base) {
  const page = await browser.newPage({ viewport: { width, height: width > 1000 ? 900 : 844 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(15000)
  await page.goto(base)
  await page.getByRole('button', { name: '新建生涯' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: '下一步' }).click()
  await page.getByText('高级设置', { exact: true }).click()
  const country = page.getByLabel('联赛所在国家')
  await country.waitFor()
  assert.equal(await country.locator('option').count(), 15)
  if (width === 390) await country.selectOption({ label: '西班牙' })
  if (width === 768) await country.selectOption({ label: '日本' })
  await page.getByLabel('世界种子').fill('42')
  await page.getByRole('button', { name: '签下第一份合同' }).click()
  const inbox = page.getByRole('link', { name: '消息中心' })
  assert.ok((await inbox.boundingBox()).width < 180, '消息入口覆盖了页面')
  const plan = page.getByRole('region', { name: '教练建议' }).locator('.btn-primary')
  const box = await plan.boundingBox()
  assert.ok(box.y + box.height < page.viewportSize().height - 64, '第一步必须在首屏')
  await plan.click()
  const saveOnly = page.getByText('只保存本周安排', { exact: true })
  const saveBox = await saveOnly.boundingBox()
  assert.ok(saveBox.y + saveBox.height <= page.viewportSize().height, '周计划保存必须直接可见')
  // 弹窗进入时整体平移，必须读取同一帧的两条底边。
  const gap = await saveOnly.evaluate(button => {
    const dialog = button.closest('[role="dialog"]').getBoundingClientRect()
    const footer = button.closest('footer').getBoundingClientRect()
    return Math.abs(dialog.bottom - footer.bottom)
  })
  assert.ok(gap <= 2, '保存栏底部不得透出其他选项')
  await saveOnly.click()
  await page.getByText('推进到下一件事', { exact: true }).waitFor()
  await page.getByText('推进一天', { exact: true }).click()
  await expectDate(page, 1)
  await page.reload()
  await expectDate(page, 1)
  const routes = ['game', 'office', 'more', 'profile', 'inbox', 'schedule', 'team', 'match', 'moves',
    'finance', 'staff', 'settings', 'timeline']
  for (const route of routes) {
    await page.goto(base + '#/' + route)
    await page.waitForFunction(r => location.hash === '#/' + r, route)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await inspect(page, width, route)
    if (route !== 'office') continue
    await page.getByText(/国家队档案/).waitFor()
    await page.getByText('洲际杯', { exact: true }).waitFor()
    await page.getByRole('button', { name: '签署代言' }).click()
    await page.getByText('本季代言', { exact: true }).waitFor()
    await page.getByText(/签约后自动结算到赛季末/).waitFor()
    assert.equal(await page.getByRole('button', { name: /参加拍摄|品牌见面会|签署代言/ }).count(), 0)
    await page.getByRole('button', { name: '联系家人' }).click()
    await page.getByText(/与家人谈心/).first().waitFor()
    await page.getByText('正在保存职业进度…', { exact: true }).waitFor({ state: 'hidden' })
    await page.reload()
    await page.getByText('本季代言', { exact: true }).waitFor()
    await page.getByText(/与家人谈心/).first().waitFor()
  }
  await page.goto(base + '#/settings')
  await page.getByRole('button', { name: /大字体/ }).click()
  await page.reload()
  await page.getByRole('button', { name: /大字体 · 已开启/ }).waitFor()
  await inspect(page, width, 'settings-large')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(base + '#/office')
  await page.getByText(/国家队档案/).waitFor()
  await inspect(page, width, 'office-large')
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(() => document.activeElement !== document.body))
  assert.deepEqual(errors, [])
  console.log(width, routes.length, '个页面无横向溢出，推进、代言和谈心重载通过')
  await page.close()
}

async function run() {
  const server = target ? null : await (await import('vite')).preview({
    preview: { host: '127.0.0.1', port: 0, open: false },
  })
  let browser
  try {
    const base = new URL(target || server.resolvedUrls.local[0]).href
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
    for (const width of [360, 375, 390, 768, 1440]) await walk(browser, width, base)
    for (const width of [360, 1440]) await journey(browser, base, width)
  } finally {
    await browser?.close()
    await server?.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
