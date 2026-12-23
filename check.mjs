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
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      await ctx.resume()
      const tone = ctx.createOscillator()
      const output = ctx.createMediaStreamDestination()
      window.volume = ctx.createGain()
      tone.connect(window.volume).connect(output)
      tone.start()
      window.track = output.stream.getAudioTracks()[0]
      return output.stream
    }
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
  await p.waitForSelector('#voice')
  await p.evaluate(() => document.fonts.ready)
  assert.equal(await p.locator('#markers span:visible, #intro p').count(), 0)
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
  await p.waitForFunction(
    () => parseFloat(document.querySelector('#rear').style.getPropertyValue('--level')) > 0.5,
  )
  await p.screenshot({ path: '/tmp/meter.png' })
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#voiceWaves')).opacity === '1')
  await p.evaluate(() => (window.volume.gain.value = 0))
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#voiceWaves')).opacity === '0')
  await p.evaluate(() => (window.volume.gain.value = 1))
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#voiceWaves')).opacity === '1')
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
  await p.screenshot({ path: '/tmp/cockpit.png' })
  await p.waitForFunction(() => Number(document.querySelector('#hud').dataset.distance) >= 9)
  assert.equal(await p.locator('#app.panic').count(), 0)
  assert.equal(await p.textContent('#markers span'), 'Smash +100')
  await p.screenshot({ path: '/tmp/target.png' })
  await p.waitForFunction(() => document.querySelector('#score').textContent === '100')
  assert.equal(await p.textContent('#markers span'), 'Dodge')
  await p.waitForSelector('#app.panic')
  await p.waitForFunction(() => document.querySelector('#alarm').getAnimations().length > 0)
  await p.screenshot({ path: '/tmp/panic.png' })
  await p.waitForFunction(() => document.querySelector('#score').textContent === '100')
  await speak('stop')
  await p.waitForFunction(() => document.querySelector('#speed').textContent === '0')
  assert.equal(await p.locator('#app.panic').count(), 0)
  await p.selectOption('select', 'pl-PL')
  assert.equal(await p.evaluate(() => window.rec.lang), 'pl-PL')
  await speak('szybko')
  for (let i = 1; i <= 2; i++) {
    await p.waitForFunction((i) => {
      const glass = document.querySelector('#glass')
      const x = Math.round(glass.width * (i === 1 ? 0.32 : 0.79))
      const y = Math.round(glass.height * (i === 1 ? 0.35 : 0.54))
      return glass
        .getContext('2d')
        .getImageData(x - 2, y - 2, 4, 4)
        .data.some((v) => v > 0)
    }, i)
    if (i === 2) {
      await speak('stop')
      await p.setViewportSize({ width: 390, height: 844 })
      await p.screenshot({ path: '/tmp/phone-cracks.png' })
      await p.setViewportSize({ width: 980, height: 600 })
      await speak('szybko')
    }
    await p.screenshot({ path: '/tmp/run' + i + '.png' })
  }
  await p.waitForSelector('#end:not([hidden])')
  assert.equal(await p.textContent('h2'), 'Wrecked')
  await p.screenshot({ path: '/tmp/dead.png' })
  await p.evaluate(() => {
    Math.random = () => 0.6
  })
  await p.click('#again')
  await p.setViewportSize({ width: 390, height: 844 })
  await speak('w lewo')
  assert.match(await p.textContent('#heard'), /lewo/i)
  await p.screenshot({ path: '/tmp/phone-seat.png' })
  await p.setViewportSize({ width: 980, height: 600 })
  await speak('szybko')
  for (const d of [65, 138, 237, 301]) {
    await p.waitForFunction((d) => Number(document.querySelector('#hud').dataset.distance) >= d, d)
    assert.equal(await p.locator('#app.hunt').count(), d === 301 ? 1 : 0)
    await p.screenshot({ path: '/tmp/road' + d + '.png' })
  }
  // A browser may revise an interim command at the same result index.
  await p.evaluate(() => {
    window.rec.onresult({ resultIndex: 0, results: [[{ transcript: 'lewo' }]] })
    window.rec.onresult({ resultIndex: 0, results: [[{ transcript: 'prawo' }]] })
  })
  assert.match(await p.textContent('#heard'), /prawo/i)
  await p.keyboard.press('Escape')
  assert.equal(await p.textContent('h2'), 'Paused')
  await p.click('#mic')
  assert.equal(await p.locator('#rear').evaluate((b) => b.style.getPropertyValue('--level')), '')
  assert.equal(await p.evaluate(() => window.track.readyState), 'ended')
  await p.click('#again')
  await p.locator('.control').nth(4).click()
  await p.waitForFunction(() => document.querySelector('#speed').textContent === '0')
  await p.locator('.control').nth(5).click()
  await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 0)
  // One right command after the first smash should clear the ice and collect the gift.
  await p.reload()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.click('#start')
  await p.waitForFunction(() => document.querySelector('#score').textContent === '100')
  await p.keyboard.press('ArrowRight')
  await p.waitForFunction(() => Number(document.querySelector('#hud').dataset.distance) >= 46)
  assert.equal(await p.textContent('#result'), 'Dodged!')
  assert.equal(await p.textContent('#markers span'), 'Smash +150')
  await p.waitForFunction(() => Number(document.querySelector('#hud').dataset.distance) >= 65)
  assert.equal(await p.textContent('#score'), '250')
  await p.keyboard.press('Escape')
  assert.match(await p.textContent('#stats'), /2 smashed · Best streak 2 · 0\/3 cracks/)
  assert.deepEqual(errors, [])
  console.log('Passed')
} finally {
  await browser.close()
}
