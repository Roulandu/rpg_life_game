/** 只通过玩家可见操作推进。下载结果留在 Playwright 的临时目录。 */
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')

function button(page, name) {
  return page.getByRole('button', { name, exact: typeof name === 'string' })
}

function date(page, elapsed) {
  const day = '一二三四五六日'[elapsed % 7]
  return page.locator('[data-dashboard-block="today"]').getByText(
    new RegExp('^第 ' + (1 + Math.floor(elapsed / 7)) + ' 周 · 周' + day + ' '),
  )
}

async function expectDate(page, elapsed) {
  const label = date(page, elapsed)
  await label.waitFor({ state: 'attached' })
  if (!await label.isVisible()) await page.getByText('今日训练与安排', { exact: true }).click()
  await label.waitFor()
}

async function checkResult(page) {
  await page.getByText('判定详情', { exact: true }).click()
  await page.getByText(/掷骰.*阈值/).waitFor()
  await page.getByRole('dialog').getByText(/成功率 \d+%/).waitFor()
}

async function playSequence(page, section) {
  const result = page.getByText('判定详情', { exact: true })
  await button(section, '查看判定数据').click()
  await section.getByRole('button', { name: /\d+%/ }).first().click()
  await button(section, '收起判定数据').click()
  await section.getByText('第 2 步').waitFor()
  const saved = await section.innerText()
  await page.reload()
  await section.getByText('第 2 步').waitFor()
  assert.equal(await section.innerText(), saved, '刷新改变了连续回合')
  await button(section, '查看判定数据').click()
  for (let i = 2; i <= 4; i++) {
    await section.getByRole('button', { name: /\d+%/ }).first().click()
    await result.or(section.getByText('第 ' + (i + 1) + ' 步')).waitFor()
    if (await result.isVisible()) return checkResult(page)
  }
  throw new Error('连续攻防超过四步')
}

async function matchday(page) {
  await button(page, /^继续比赛日/).click()
  const jump = button(page, '跳到下一关键回合').and(page.locator('button:enabled'))
  const finish = button(page, '完成比赛')
  const exit = button(page, '返回主页')
  const skip = button(page, /跳过剩余回合/)
  let selected = false
  const section = page.getByRole('region', { name: '连续攻防' })
  for (let step = 0; step < 12; step++) {
    await jump.or(finish).or(exit).or(skip).first().waitFor()
    if (await exit.isVisible()) {
      await exit.click()
      return selected
    }
    if (await skip.isVisible()) {
      if (await section.isVisible()) {
        await playSequence(page, section)
        await button(page, '继续比赛').click()
        selected = true
      } else if (selected) {
        await skip.click()
        await button(page, '继续手操').click()
        await skip.click()
        await button(page, '确认托管本场').click()
        await exit.waitFor()
      } else {
        await button(page, '展开计算依据').click()
        await page.getByRole('dialog').getByRole('button', { name: /%/ }).first().click()
        await checkResult(page)
        await button(page, '继续比赛').click()
        selected = true
      }
    } else if (await finish.isVisible()) {
      await finish.click()
      await exit.waitFor()
    } else {
      await jump.click()
    }
  }
  throw new Error('比赛没有正常结束')
}

async function fourWeeks(page) {
  let decisions = 0
  const live = button(page, /^继续比赛日/)
  for (let elapsed = 0; elapsed < 28; elapsed++) {
    await expectDate(page, elapsed)
    await button(page, '推进一天').click()
    const tomorrow = date(page, elapsed + 1)
    await tomorrow.or(live).waitFor({ state: 'attached' })
    if (await live.isVisible() && await matchday(page)) decisions++
    await expectDate(page, elapsed + 1)
  }
  assert.ok(decisions > 0, '四周内未亲自选择关键回合')
  return decisions
}

async function downloadSave(page, base) {
  await page.goto(base + '#/settings')
  const [download] = await Promise.all([
    page.waitForEvent('download'), button(page, /导出当前存档/).click(),
  ])
  assert.match(download.suggestedFilename(), /\.json$/i)
  const file = await download.path()
  const { world, saveId } = JSON.parse(await readFile(file, 'utf8'))
  assert.ok(saveId && world.players[world.playerId])
  assert.equal(world.week, 5)
  assert.equal(world.day, 1)
  assert.equal(world.lastMatch.status, 'final')
  return { file, saveId, world }
}

async function inspectBackup(page, file) {
  const source = JSON.parse(await readFile(file, 'utf8'))
  source.checksum = 'invalid'
  const buffer = Buffer.from('\ufeff' + JSON.stringify(source) + '\r\n')
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), button(page, /体检旧存档/).click()])
  await picker.setFiles({ name: 'legacy.json', mimeType: 'application/json', buffer })
  await page.getByText(/无法确认原始数据/).waitFor()
  const [backup] = await Promise.all([page.waitForEvent('download'), button(page, '下载原件备份').click()])
  assert.ok((await readFile(await backup.path())).equals(buffer), '存档原件备份字节不一致')
  const [copy] = await Promise.all([page.waitForEvent('download'), button(page, '下载修复副本').click()])
  const repaired = JSON.parse(await readFile(await copy.path(), 'utf8'))
  assert.deepEqual(repaired.world, source.world)
  assert.equal(repaired.saveId, undefined)
  await button(page, '关闭').click()
}

async function roundTrip(page, base) {
  await page.goto(base + '#/settings')
  await button(page, /立即保存/).click()
  await page.getByText('已保存。', { exact: true }).waitFor()
  const saved = await downloadSave(page, base)
  await page.reload()
  const loaded = await downloadSave(page, base)
  assert.equal(loaded.saveId, saved.saveId)
  assert.deepEqual(loaded.world, saved.world)
  await inspectBackup(page, saved.file)
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), button(page, /导入存档/).click()])
  await picker.setFiles({ name: 'career.json', mimeType: 'application/json', buffer: await readFile(saved.file) })
  await page.getByText('发现同一生涯的存档').waitFor()
  await button(page, '另存为新生涯').click()
  await expectDate(page, 28)
  await page.reload()
  await expectDate(page, 28)
  const copy = await downloadSave(page, base)
  assert.notEqual(copy.saveId, saved.saveId)
  assert.deepEqual(copy.world, { ...saved.world, updatedAt: copy.world.updatedAt })
}

async function journey(browser, base, width) {
  const page = await browser.newPage({ viewport: { width, height: 860 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(15000)
  try {
    await page.goto(base)
    await button(page, '新建生涯').click()
    for (let i = 0; i < 3; i++) await page.getByRole('button', { name: '下一步' }).click()
    await page.getByText('高级设置', { exact: true }).click()
    await page.getByLabel('世界种子').fill('42')
    await button(page, '签下第一份合同').click()
    const decisions = await fourWeeks(page)
    await roundTrip(page, base)
    assert.deepEqual(errors, [])
    console.log(width, '推进 28 日，亲自选择', decisions, '场，保存刷新、导出、另存导入及再次重载通过')
  } finally {
    await page.close()
  }
}

module.exports = { journey, expectDate }
