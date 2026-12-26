/** 需要本机 Playwright，使用全新浏览器上下文，不接触玩家真实存档。 */
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const base = process.env.GAME_URL || 'http://127.0.0.1:5183/'

async function inspect(page, width, route) {
  await page.evaluate(() => document.fonts.ready)
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    content: document.body.innerText.length,
  }))
  assert.equal(layout.overflow, 0, route + ' 横向滚动 ' + layout.overflow)
  assert.ok(layout.content > 20, route + ' 页面为空')
  if (process.env.SCREENSHOTS && ['office', 'game', 'schedule'].includes(route)) {
    const file = path.join(process.env.SCREENSHOTS, width + '-' + route + '.png')
    await page.screenshot({ path: file, fullPage: true })
  }
}

async function walk(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 1000 ? 900 : 844 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(15000)
  await page.goto(base)
  await page.getByRole('button', { name: '新建生涯' }).click()
  await page.getByLabel('世界种子').fill('42')
  await page.getByRole('button', { name: '签下第一份合同' }).click()
  await page.getByText('推进一天', { exact: true }).click()
  await page.getByText(/周二/).first().waitFor()
  await page.reload()
  await page.getByText(/周二/).first().waitFor()
  const routes = ['game', 'office', 'more', 'profile', 'inbox', 'schedule', 'team', 'match', 'moves',
    'finance', 'staff', 'settings', 'timeline']
  for (const route of routes) {
    await page.goto(base + '#/' + route)
    await page.waitForFunction(r => location.hash === '#/' + r, route)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await inspect(page, width, route)
    if (route !== 'office') continue
    await page.getByRole('button', { name: '签署代言' }).click()
    await page.getByRole('button', { name: '参加拍摄' }).click()
    await page.getByText('本期已履约').waitFor()
    await page.getByRole('button', { name: '联系家人' }).click()
    await page.reload()
    await page.getByText(/与家人谈心/).first().waitFor()
  }
  assert.deepEqual(errors, [])
  console.log(width, routes.length, '个页面无横向溢出，推进、代言和谈心重载通过')
  await page.close()
}

async function run() {
  const browser = await chromium.launch({ channel: 'chromium', executablePath: process.env.CHROMIUM_PATH })
  try {
    for (const width of [360, 390, 768, 1440]) await walk(browser, width)
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
