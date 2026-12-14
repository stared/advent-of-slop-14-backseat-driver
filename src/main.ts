import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-ext-700.css'
import '@fontsource/black-ops-one/latin-400.css'
import './style.css'
import { impact, unlockSound } from './sound'
import { createWorld, road, heading } from './world'

const labels = ['Left', 'Right', 'Slow', 'Fast', 'Stop', 'Go']
const polish = ['Lewo', 'Prawo', 'Wolno', 'Szybko', 'Stop', 'Jedź']
const keys = ['←', '→', '↓', '↑', '■', '▶']
document.querySelector('#app')!.innerHTML = `
<div id="moon"></div>
<canvas id="road"></canvas>
<div class="layer" id="shade"></div>
<svg id="hood" viewBox="0 0 1200 140" preserveAspectRatio="none">
<path fill="#870d2c" d="M0 39L182 7 430 1H770L1018 7 1200 39V140H0Z"/>
<path fill="#f53148" d="M0 44L182 10 430 4H770L1018 10 1200 44 1200 92H0"/>
<path fill="#bd1135" d="M0 42L201 10 80 66H0M1200 42L999 10 1120 66H1200"/>
<path fill="#242036" d="M434 4H580L569 90H330M766 4H620L631 90H870"/>
<path fill="#ff817e" d="M103 61L212 10 235 9M1097 61L988 10 965 9"/>
<path stroke="#121329" stroke-width="8" d="M54 68L493 32M670 65L1110 35M110 82L316 46M723 81L939 48"/>
<path fill="#090b18" d="M0 44Q600 91 1200 44V140H0"/>
</svg>
<canvas id="glass"></canvas>
<section id="intro"><h1>Back-Sleigh<span>Driver</span></h1>
<p>Smash the monsters. <em>Dodge the ice.</em></p>
<button class="primary" id="voice"><span>Turn on mic</span></button>
<button id="start">Drive manually ❯</button></section>
<div id="hud" hidden><div><strong id="score"></strong> pts</div><div><strong id="speed"></strong> km/h</div><div>Glass <span id="damage"></span></div><button id="pause" aria-label="Pause">❚❚</button></div>
<section id="end" hidden><h2></h2><p></p><button class="primary" id="again"></button></section>
<div id="heard" role="status" hidden></div><div id="notice"></div>
<footer><button id="mic"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg><span>Turn on mic</span></button>
<select aria-label="Voice language"><option value="en-US">EN</option><option value="pl-PL">PL</option></select>
${labels.map((l, i) => `<button class="control"><kbd>${keys[i]}</kbd><span>${l}</span></button>`).join('')}</footer>`
const el = (id: string) => document.getElementById(id)!
const world = createWorld(el('road') as HTMLCanvasElement)
const controls = Array.from(document.querySelectorAll<HTMLButtonElement>('.control'))
const glass = el('glass') as HTMLCanvasElement
function cracks(n: number) {
  const w = (glass.width = innerWidth),
    h = (glass.height = innerHeight),
    c = glass.getContext('2d')!
  let seed = 353
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < n; k++) {
    c.save()
    c.translate(w * [0.21, 0.79, 0.51][k]!, h * [0.39, 0.54, 0.42][k]!)
    const path = new Path2D()
    for (let i = 0; i < 16; i++) {
      let x = 0,
        y = 0,
        a = (i + rand()) * 0.393
      path.moveTo(x, y)
      for (let j = 0; j < 4 + rand() * 9; j++) {
        const r = h * (0.008 + rand() * 0.041)
        x += Math.cos(a) * r
        y += Math.sin(a) * r
        path.lineTo(x, y)
        if (rand() < 0.51) {
          path.lineTo(x + r * Math.cos(a + 0.95), y + r * Math.sin(a + 0.95))
          path.moveTo(x, y)
        }
        a += rand() - 0.5
      }
    }
    c.strokeStyle = '#14213d88'
    c.lineWidth = 3
    c.stroke(path)
    c.strokeStyle = '#eeffff'
    c.lineWidth = 1.1
    c.stroke(path)
    c.restore()
  }
}
let phase = 'intro',
  steer = 0,
  elapsed = 0,
  x = 0,
  speed = 0,
  target = 0,
  dist = 0,
  next = 0,
  hits = 0,
  score = 0,
  shake = 0
let enemies = [world.spawn(0, 0, 6.45), world.spawn(1, -3.8, 12), world.spawn(2, 3.8, 11)]
let timer = 0
function notice(msg: string) {
  clearTimeout(timer)
  el('notice').innerHTML = '<span></span>'
  el('notice').firstChild!.textContent = msg
  timer = window.setTimeout(() => el('notice').replaceChildren(), 2300)
}
function start() {
  unlockSound()
  el('notice').replaceChildren()
  if (phase !== 'paused') {
    enemies.forEach((e) => e.mesh.removeFromParent())
    steer = elapsed = x = dist = hits = score = speed = shake = 0
    target = 12
    next = 58
    cracks(0)
    enemies = [world.spawn(0, -0.75, 18), world.spawn(1, 0, 38), world.spawn(2, -2.35, 29)]
  }
  el('hud').dataset.distance = String(Math.floor(dist))
  phase = 'play'
  el('intro').hidden = el('end').hidden = el('shade').hidden = true
  el('hud').hidden = false
}
function halt(dead = false) {
  phase = dead ? 'dead' : 'paused'
  el('hud').hidden = true
  el('end').hidden = el('shade').hidden = false
  el('shade').style.background = '#090b21aa'
  document.querySelector('h2')!.textContent = dead ? 'Wrecked' : 'Paused'
  document.querySelector('#end p')!.textContent =
    score + ' pts · ' + Math.floor(dist) + ' m · ' + hits + '/3 ice hits'
  el('again').textContent = dead ? 'Restart' : 'Resume'
}
el('start').onclick = el('again').onclick = start
el('pause').onclick = () => halt()
document.onvisibilitychange = () => {
  if (document.hidden) {
    if (phase === 'play') halt()
    if (speech) disconnect()
  }
}
window.onresize = () => cracks(hits)
function drive(i: number) {
  if (phase !== 'play') {
    if (i === 4) return
    start()
  }
  if (i < 2) steer = (i ? 1 : -1) * 0.34
  else target = [6, 21, 0, 12][i - 2]!
  const b = controls[i]!
  b.classList.add('on')
  setTimeout(() => b.classList.remove('on'), 260)
}
let held = 0
controls.forEach((b, i) => {
  b.onclick = () => drive(i)
  if (i < 2) {
    b.onpointerdown = (e) => {
      if (phase !== 'play') start()
      b.setPointerCapture(e.pointerId)
      held = i ? 1 : -1
    }
    b.onlostpointercapture = () => (held = 0)
  }
})
window.onkeyup = (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') held = 0
}
window.onblur = () => (held = 0)
window.onkeydown = (e) => {
  if (e.target instanceof HTMLSelectElement || e.repeat) return
  if (e.key === 'Escape') {
    if (phase === 'play') halt()
    else if (phase === 'paused') start()
    return
  }
  if (e.key === 'Enter' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
  const i = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'Enter'].indexOf(e.key)
  if (i >= 0) {
    e.preventDefault()
    if (i < 2) held = i ? 1 : -1
    drive(i)
  }
}
let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.08, (now - last) / 1000)
  last = now
  if (phase === 'play') {
    elapsed += dt
    speed += Math.sign(target - speed) * Math.min(Math.abs(target - speed), dt * (target ? 10 : 32))
    dist += speed * dt
    if (held) steer = held * 0.22
    const turn = Math.sign(steer) * Math.min(dt, Math.abs(steer))
    steer -= turn
    const drift = (heading(dist) - heading(dist + 5)) * speed * dt * 0.24
    x += turn * 6.5 + drift
    if (Math.abs(x) > 5) {
      x = Math.sign(x) * 4.85
      speed *= 0.72
      shake = 0.12
      steer = 0
    }
    shake *= Math.exp(-dt * 7)
    if (dist + 88 > next) {
      const kind = Math.random() < 0.45 ? 1 : Math.random() < 0.5 ? 0 : 2
      enemies.push(world.spawn(kind, (Math.random() - 0.5) * (kind === 2 ? 5 : 8), next))
      next += 15 + Math.random() * 15
    }
    enemies = enemies.filter((e) => {
      const ahead = e.at - dist,
        t = elapsed + e.at * 0.27
      const gift = e.kind === 2,
        ice = e.kind === 1
      const sway = ice ? 0 : gift ? 2 * Math.sin(t * 1.6) : 0.95 * Math.sin(t * 1.18)
      const lateral = e.offset + sway
      e.mesh.position.set(road(e.at) + lateral, gift ? Math.abs(Math.sin(t * 4)) * 0.8 : 0, -ahead)
      e.mesh.rotation.y = -Math.atan(heading(e.at)) + (ice ? 0 : 0.25 * Math.cos(t * 2))
      e.mesh.rotation.z = ice ? 0 : gift ? 0.19 * Math.sin(t * 4) : 0.09 * Math.sin(t * 3)
      if (ahead > 2.65) return true
      const delta = lateral - x
      if (ahead > 0 && Math.abs(delta) < 1.56) {
        impact(e.kind)
        world.burst(e.mesh.position.x, e.kind)
        shake = ice ? 0.58 : 0.35
        if (ice) {
          e.mesh.removeFromParent()
          cracks(++hits)
          speed *= 0.4
          if (hits === 3) halt(true)
          else notice('Cracked windshield · ' + hits + ' / 3')
        } else {
          world.launch(e.mesh, delta)
          score += gift ? 150 : 100
          speed *= 0.9
          notice(gift ? '+150 · Present smashed' : '+100 · Snowman smashed')
        }
        return false
      }
      if (ahead > 0) return true
      e.mesh.removeFromParent()
      return false
    })
    el('hud').dataset.distance = String(Math.floor(dist))
    el('score').textContent = String(score)
    el('speed').textContent = String(Math.round(speed * 3.6))
    el('damage').textContent = '◆'.repeat(3 - hits) + '◇'.repeat(hits)
  }
  const hero = phase === 'intro'
  if (hero)
    for (const e of enemies) {
      e.mesh.position.z = dist - e.at
      if (hero && innerWidth / innerHeight < 0.85) {
        if (e.offset === 0) e.mesh.position.z += 0.45
        else {
          e.mesh.position.z = -14
          e.mesh.position.x = Math.sign(e.offset) * Math.min(3.8, (innerWidth / innerHeight) * 7.7)
        }
      } else if (hero) {
        e.mesh.position.x = e.offset
        if (e.offset > 0) e.mesh.position.z = -Math.max(11, (15 * 1.25 * innerHeight) / innerWidth)
      }
      e.mesh.rotation.y = hero ? -0.16 : 0
    }
  world.render(dist, x, hero, phase === 'paused' ? 0 : dt, phase === 'play' ? shake : 0)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

type Speech = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  abort(): void
  onstart: () => void
  onspeechstart: () => void
  onspeechend: () => void
  onresult: (event: {
    resultIndex: number
    results: { length: number; [i: number]: { isFinal: boolean; 0: { transcript: string } } }
  }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
}
type SpeechConstructor = new () => Speech
const api = window as Window & {
  SpeechRecognition?: SpeechConstructor
  webkitSpeechRecognition?: SpeechConstructor
}
const Recognition = api.SpeechRecognition ?? api.webkitSpeechRecognition
const language = document.querySelector('select')!
const words: Record<string, number> = {
  left: 0,
  lewo: 0,
  lewa: 0,
  lewej: 0,
  right: 1,
  write: 1,
  prawo: 1,
  prawa: 1,
  prawej: 1,
  slow: 2,
  slower: 2,
  wolno: 2,
  wolniej: 2,
  zwolnij: 2,
  fast: 3,
  faster: 3,
  accelerate: 3,
  szybko: 3,
  szybciej: 3,
  przyspiesz: 3,
  przyśpiesz: 3,
  stop: 4,
  brake: 4,
  stój: 4,
  zatrzymaj: 4,
  hamuj: 4,
  go: 5,
  run: 5,
  start: 5,
  jedź: 5,
  jedz: 5,
  jazda: 5,
  rusz: 5,
}
let speech: Speech | undefined
function disconnect() {
  const old = speech
  speech = undefined
  old?.abort()
  el('heard').hidden = true
  el('mic').setAttribute('aria-pressed', 'false')
  el('voice').querySelector('span')!.textContent =
    language.value === 'pl-PL' ? 'Włącz mikrofon' : 'Turn on mic'
  el('mic').classList.remove('on')
  el('mic').querySelector('span')!.textContent = language.value === 'pl-PL' ? 'Włącz mikrofon' : 'Turn on mic'
}
function connect(retry = false) {
  if (!Recognition) {
    notice('Voice unavailable · use Chrome or tap the controls')
    return
  }
  const rec = (speech = new Recognition())
  rec.continuous = true
  rec.interimResults = true
  rec.lang = language.value
  const counts = new Map<number, number>()
  const pl = language.value === 'pl-PL'
  const listening = pl ? 'Słucham' : 'Listening'
  const status = (msg: string) => {
    if (speech !== rec) return
    el('heard').hidden = false
    el('heard').textContent = msg
  }
  rec.onstart = () => {
    if (speech !== rec) return
    el('mic').classList.add('on')
    el('mic').setAttribute('aria-pressed', 'true')
    el('mic').querySelector('span')!.textContent = listening
    el('voice').querySelector('span')!.textContent = pl ? 'Powiedz „jedź”' : 'Say “go” to drive'
    status(listening + ' · ' + (pl ? 'PL' : 'EN'))
  }
  rec.onspeechstart = () => status(pl ? 'Słyszę…' : 'Hearing you…')
  rec.onspeechend = () => {
    if (el('heard').textContent?.endsWith('…')) status(listening)
  }
  rec.onresult = (e) => {
    if (speech !== rec) return
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const list =
        e.results[i]![0].transcript.toLowerCase()
          .match(/\p{L}+/gu)
          ?.filter((w) => Object.hasOwn(words, w)) ?? []
      const latest = list.at(-1)
      status(
        latest
          ? '✓ ' + latest + ' · ' + ['←', '→', '22 km/h', '76 km/h', '0 km/h', '43 km/h'][words[latest]!]
          : (pl ? 'Nie rozumiem · ' : 'Try again · ') + e.results[i]![0].transcript.slice(-24),
      )
      const done = counts.get(i) ?? 0
      for (const word of list.slice(done)) {
        drive(words[word]!)
      }
      counts.set(i, Math.max(done, list.length))
    }
  }
  rec.onerror = (e) => {
    if (speech !== rec || e.error === 'no-speech') return
    disconnect()
    notice(
      e.error === 'not-allowed'
        ? 'Microphone blocked · check browser permissions'
        : 'Voice unavailable · ' + e.error,
    )
  }
  rec.onend = () => {
    if (rec === speech) status(pl ? 'Łączenie…' : 'Reconnecting…')
    if (rec === speech)
      setTimeout(() => {
        if (rec === speech) connect(true)
      }, 350)
  }
  try {
    if (!retry) status(pl ? 'Zezwól na mikrofon…' : 'Allow microphone access…')
    rec.start()
  } catch {
    disconnect()
    notice('Voice unavailable · use the controls')
  }
}
el('mic').onclick = () => {
  unlockSound()
  if (speech) {
    disconnect()
    el('notice').replaceChildren()
  } else connect()
}
el('voice').onclick = () => (speech ? start() : el('mic').click())
el('voice').prepend(el('mic').querySelector('svg')!.cloneNode(true))
language.onchange = () => {
  const enabled = !!speech
  disconnect()
  controls.forEach(
    (b, i) => (b.querySelector('span')!.textContent = (language.value === 'pl-PL' ? polish : labels)[i]!),
  )
  if (enabled) connect()
  language.blur()
}
