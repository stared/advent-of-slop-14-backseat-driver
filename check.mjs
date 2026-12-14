import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  await p.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        window.rec = this
        this.onstart()
      }
      abort() {}
    }
    Math.random = () => 0.4
  })
  await p.goto(process.env.BASE || 'http://localhost:5173/')
  await p.waitForSelector('#start')
  await p.evaluate(() => document.fonts.ready)
  for (const [width, height, file] of [
    [1200, 630, '/tmp/sleigh-preview'],
    [390, 844, '/tmp/mobile'],
    [844, 390, '/tmp/landscape'],
    [1440, 900, '/tmp/desk'],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(600)
    await p.screenshot({ path: file + '.png' })
  }
  await p.setViewportSize({ width: 980, height: 600 })
  await p.click('#voice')
  const speak = async (transcript) =>
    p.evaluate(
      (transcript) =>
        window.rec.onresult({
          resultIndex: window.n || 0,
          results: Object.assign({ length: (window.n || 0) + 1 }, { [window.n || 0]: [{ transcript }] }),
        }) || (window.n = (window.n || 0) + 1),
      transcript,
    )
  await speak('run')
  await p.waitForFunction(() => document.querySelector('#score').textContent === '100')
  await speak('stop')
  await p.waitForFunction(() => document.querySelector('#speed').textContent === '0')
  await p.selectOption('select', 'pl-PL')
  assert.equal(await p.evaluate(() => window.rec.lang), 'pl-PL')
  await speak('szybko')
  for (let i = 1; i <= 2; i++) {
    await p.waitForFunction(
      (i) => document.querySelector('#damage').textContent === '◆'.repeat(3 - i) + '◇'.repeat(i),
      i,
    )
    await p.screenshot({ path: '/tmp/run' + i + '.png' })
  }
  await p.waitForSelector('#end:not([hidden])')
  assert.equal(await p.textContent('h2'), 'Wrecked')
  await p.screenshot({ path: '/tmp/dead.png' })
  await p.evaluate(() => {
    Math.random = () => 0.85
  })
  await p.click('#again')
  await speak('w lewo')
  assert.match(await p.textContent('#heard'), /lewo/)
  await speak('szybko')
  for (const d of [65, 138, 237, 301]) {
    await p.waitForFunction((d) => Number(document.querySelector('#hud').dataset.distance) >= d, d)
    await p.screenshot({ path: '/tmp/road' + d + '.png' })
  }
  await p.keyboard.press('Escape')
  assert.equal(await p.textContent('h2'), 'Paused')
  assert.deepEqual(errors, [])
  console.log('Passed')
} finally {
  await browser.close()
}
