import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-ext-700.css'
import '@fontsource/black-ops-one/latin-400.css'
import './style.css'
import cockpit from './cockpit.html?raw'
import { impact, unlockSound, monitorMic, cue } from './sound'
import { createWorld } from './world'
import { road, heading, separation, loop, type Fork } from './route'
import { inHunt, type EventKind } from './crossing'

const labels = ['Left', 'Right', 'Slow', 'Fast', 'Stop', 'Go']
const polish = ['Lewo', 'Prawo', 'Wolno', 'Szybko', 'Stop', 'Jedź']
document.querySelector('#app')!.innerHTML = `
<div id="moon"></div>
<canvas id="road"></canvas>
<div class="layer" id="shade"></div>
<canvas id="glass"></canvas>
<svg id="rail" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true">
<path fill="#650f28" d="M0 0Q500 86 1000 0V80H0Z"/>
<path fill="#b41d35" d="M0 0Q500 86 1000 0V34Q500 90 0 34Z"/>
<path fill="none" stroke="#f8be55" stroke-width="7" d="M0 4Q500 90 1000 4"/>
</svg>
<div id="markers" aria-hidden="true"><span></span><span></span><span></span></div>
${cockpit}
<section id="intro"><h1>Back-Sleigh<span>Driver</span></h1>
<p>Run over <b>snowmen &amp; gifts</b> for points.<br>Dodge <em>spiky ice</em>. Three cracks end the run.</p>
<button class="primary" id="voice"><span>Turn on mic</span></button>
<button id="start">Drive manually ❯</button></section>
<div id="hud" hidden><div><strong id="score"></strong> pts</div><div><strong id="speed"></strong> km/h</div><button id="pause" aria-label="Pause">❚❚</button></div>
<div id="result" role="status"></div>
<section id="end" hidden><h2></h2><p></p><div id="stats"></div><button class="primary" id="again"></button></section>
<div id="notice"></div>
<footer id="console"><button id="mic"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/></svg><span>Turn on mic</span></button>
<select aria-label="Voice language"><option value="en-US">EN</option><option value="pl-PL">PL</option></select>
<span id="prompt">Say</span>
${labels.map((l) => `<button class="control"><span>${l}</span></button>`).join('')}</footer>`
const el = (id: string) => document.getElementById(id)!
// The inset lip is a quadratic arc. Rotate each inscription along its tangent.
const panel = el('console')
function bendLabels() {
  const width = panel.offsetWidth
  const rise = parseFloat(getComputedStyle(panel).getPropertyValue('--rise'))
  for (const item of panel.children) {
    const label = item as HTMLElement
    const u = (2 * label.offsetLeft + label.offsetWidth) / width - 1
    const tilt = Math.atan((-4 * rise * u) / width)
    label.style.transform = `translateY(${-rise * u * u}px) rotate(${tilt}rad)`
  }
}
const layout = new ResizeObserver(bendLabels)
layout.observe(panel)
for (const item of panel.children) layout.observe(item)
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
    c.translate(w * [0.32, 0.79, 0.51][k]!, h * [0.35, 0.54, 0.42][k]!)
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
  yaw = 0,
  elapsed = 0,
  x = 0,
  speed = 0,
  target = 0,
  dist = 0,
  next = 0,
  hits = 0,
  score = 0,
  smashed = 0,
  streak = 0,
  longest = 0,
  shake = 0
let enemies = [world.spawn(0, 0, 6.45), world.spawn(1, -3.8, 12), world.spawn(2, 3.8, 11)]
let choice = 0,
  branch = 0,
  drop = 0,
  danger = 1,
  bonus = 0,
  coffee = 0
let fork: Fork = 'scenic',
  eventKind: EventKind = 'hunt'
function newLap() {
  choice = 0
  world.crossing.reset()
  el('rear').classList.remove('chased')
  const roll = Math.random()
  eventKind = roll < 0.46 ? 'chase' : roll < 0.78 ? 'hunt' : 'car'
  const route = Math.random()
  fork = route < 0.38 ? 'scenic' : route < 0.8 ? 'risk' : 'cliff'
  danger = Math.random() < 0.5 ? -1 : 1
}
function feedback(message: string, tone = 'gold') {
  const box = el('result')
  box.className = tone
  const label = document.createElement('span')
  label.textContent = message
  box.replaceChildren(label)
}
function damage(reason: string) {
  streak = 0
  impact(1)
  shake = 0.58
  cracks(++hits)
  feedback(reason + ' · Crack ' + hits + '/3', 'danger')
  speed *= 0.4
  if (hits >= 3) halt(true)
}
function spawnAhead() {
  while (dist + 80 > next) {
    const d = next % loop
    const base = next - d
    if (d < 86 || d >= 282) {
      const roll = Math.random()
      const kind = roll < 0.27 ? 0 : roll < 0.45 ? 1 : roll < 0.61 ? 3 : roll < 0.71 ? 4 : roll < 0.79 ? 5 : 2
      enemies.push(world.spawn(kind, (Math.random() - 0.5) * (kind === 2 ? 5 : 8), next))
      next += 15 + Math.random() * 15
    } else if (d < 196) {
      if (eventKind === 'hunt') enemies.push(world.spawn(0, 0, base + 124))
      enemies.push(world.spawn(Math.random() < 0.5 ? 4 : 5, 0, base + 155))
      enemies.push(world.spawn(3, 0, base + 177))
      next = base + 202
    } else {
      for (const side of [-1, 1]) {
        const hard = fork === 'risk' && side === danger
        if (fork === 'cliff' && side === danger) continue
        enemies.push(world.spawn(hard ? 1 : 0, side * 3, base + 229))
        enemies.push(world.spawn(hard ? 3 : 2, side * 3, base + 258))
        if (hard) enemies.push(world.spawn(4, side * 3, base + 243))
      }
      next = base + (eventKind === 'hunt' ? loop + 12 : 296)
    }
  }
}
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
    yaw = steer = elapsed = x = dist = hits = score = speed = shake = 0
    smashed = streak = longest = 0
    branch = bonus = coffee = drop = 0
    newLap()
    target = 12
    next = 85
    cracks(0)
    enemies = [world.spawn(0, -0.75, 18), world.spawn(1, -0.5, 45), world.spawn(2, 1.65, 66, 0.24)]
  }
  el('hud').dataset.distance = String(Math.floor(dist))
  phase = 'play'
  el('intro').hidden = el('end').hidden = el('shade').hidden = true
  el('cockpit').hidden = el('rear').hidden = el('hud').hidden = false
}
function halt(dead = false) {
  el('app').classList.remove('panic', 'bonus')
  if (!dead) el('result').replaceChildren()
  phase = dead ? 'dead' : 'paused'
  el('cockpit').hidden = el('rear').hidden = el('hud').hidden = true
  el('end').hidden = el('shade').hidden = false
  el('shade').style.background = '#090b21aa'
  document.querySelector('h2')!.textContent = dead ? 'Wrecked' : 'Paused'
  document.querySelector('#end p')!.textContent = score + ' pts · ' + Math.floor(dist) + ' m'
  el('stats').textContent = smashed + ' smashed · Best streak ' + longest + ' · ' + hits + '/3 cracks'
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
let responseTimer = 0
function respond(i: number, spoken?: string) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduced) {
    el('hoof').animate(
      [
        { transform: 'translate(-22px, 42px)' },
        { transform: 'translate(4px,-5px)' },
        { transform: 'translate(0,12px)' },
        { transform: 'translate(4px,-5px)' },
        { transform: 'translate(-22px,42px)' },
      ],
      { duration: 510, easing: 'ease-out' },
    )
    el('spark').animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 55 })
    el('santa').animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }],
      { duration: 380, delay: 85 },
    )
    el('deer').animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }],
      { duration: 240 },
    )
  }
  clearTimeout(responseTimer)
  el('heard').hidden = false
  el('heard').textContent = (spoken ?? controls[i]!.querySelector('span')!.textContent) + '!'
  responseTimer = window.setTimeout(() => (el('heard').hidden = true), 1700)
}
function drive(i: number, spoken?: string) {
  if (phase === 'fall') return
  if (phase !== 'play') {
    if (i === 4) return
    start()
  }
  if (i < 2) {
    const direction = i ? 1 : -1
    if (dist % loop >= 147 && dist % loop < 200) choice = direction
    if (target === 0 && speed === 0) target = 6
    if (yaw * direction < 0) yaw *= 0.25
    steer = direction * Math.min(1.25, 0.52 + Math.max(0, steer * direction))
  } else {
    target = [6, 21, 0, 12][i - 2]!
    if (!target) steer = 0
  }
  respond(i, spoken)
  const b = controls[i]!
  b.classList.add('on')
  setTimeout(() => b.classList.remove('on'), 260)
}
let held = 0
controls.forEach((b, i) => {
  b.onclick = (event) => {
    if (i >= 2 || !event.detail) drive(i)
  }
  if (i < 2) {
    b.onpointerdown = (e) => {
      drive(i)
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
function sway(kind: number, time: number) {
  if (kind === 3) return 1.25 * Math.asin(Math.sin(time * 1.52))
  if (kind === 1 || kind >= 4) return 0
  return kind === 2 ? 2 * Math.sin(time * 1.6) : 0.95 * Math.sin(time * 1.18)
}

function valueOfTarget(kind: number, offset: number) {
  const risk = fork === 'risk' && Math.sign(offset) === danger && branch === danger
  return (kind === 3 ? 250 : kind === 2 ? 150 : 100) *
    (bonus > 0 ? 2 : 1) * (risk ? 2 : 1) * (streak >= 2 ? 2 : 1)
}

// The title screen is a key to the same road signs used while driving.
// During play show just the next decision, so distant signs never cover closer targets.
const markers = Array.from(el('markers').children) as HTMLElement[]
function markTargets(hero: boolean) {
  let count = 0
  if (hero || phase === 'play') {
    for (const e of enemies) {
      const ahead = e.at - dist
      if (ahead < 2.65 || ahead > 36 || (separation(e.at) && branch !== Math.sign(e.offset))) continue
      const point = world.ground(e.mesh)
      if (Math.abs(point.x) > 1 || point.z > 1) continue
      const tag = markers[count++]!
      const cold = e.kind === 1
      const slow = e.kind === 3 && speed < 15
      const label = cold ? 'Dodge' : slow ? '54 km/h or dodge' :
        e.kind === 4 ? '×2 points' : e.kind === 5 ? 'Steady steering' :
        'Smash +' + valueOfTarget(e.kind, e.offset)
      if (tag.textContent !== label) {
        tag.textContent = label
        tag.className = cold ? 'ice' : slow ? 'warning' : ''
      }
      tag.hidden = false
      tag.style.left = 'clamp(2.8em, ' + (point.x + 1) * 50 + '%, 100% - 2.8em)'
      tag.style.top = Math.min(hero ? 82 : 73, (1 - point.y) * 50 + 2.3) + '%'
      if (!hero) break
    }
  }
  for (; count < markers.length; count++) markers[count]!.hidden = true
}

let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.08, (now - last) / 1000)
  last = now
  if (phase === 'fall') {
    drop += dt
    dist += dt * 6
    if (drop >= 0.95) halt(true)
  }
  if (phase === 'play') {
    elapsed += dt
    coffee = Math.max(0, coffee - dt)
    bonus = Math.max(0, bonus - dt)
    el('app').classList.toggle('sober', coffee > 0)
    el('app').classList.toggle('bonus', bonus > 0)
    const prev = dist % loop
    speed += Math.sign(target - speed) * Math.min(Math.abs(target - speed), dt * (target ? 10 : 32))
    // Turn the nose first. Travel along that heading, then gently align with the road.
    const input = held || Math.sign(steer)
    const travel = speed * dt
    steer -= Math.sign(steer) * Math.min(Math.abs(steer), dt * Math.min(speed / 10, 1))
    const desiredYaw = input * Math.min(0.35, 4.7 / Math.max(speed, 1))
    yaw += (desiredYaw - yaw) * (1 - Math.exp(-travel * (coffee > 0 ? 0.97 : 0.62)))
    const drift = (heading(dist) - heading(dist + 5)) * travel * (coffee > 0 ? 0 : 0.24)
    dist += travel * Math.cos(yaw)
    x += travel * Math.sin(yaw) + drift
    const d = dist % loop
    if (d < prev) newLap()
    // Give a spoken route choice time to cross the road before the divider.
    if (choice && d >= 175 && d < 200) {
      x += (choice * 2.9 - x) * (1 - Math.exp(-travel * 0.13))
    }
    if (d >= 200 && d < 280) {
      if (!branch) branch = choice || (x < 0 ? -1 : 1)
      x = branch * Math.max(Math.min(1.05, (d - 200) * 0.22), branch * x)
      if (fork === 'cliff' && branch === danger && d >= 236) {
        phase = 'fall'
        impact(1)
        return requestAnimationFrame(frame)
      }
    } else branch = 0
    if (Math.abs(x) > 5) {
      x = Math.sign(x) * 4.85
      speed *= 0.72
      shake = 0.12
      yaw = steer = 0
    }
    shake *= Math.exp(-dt * 7)
    spawnAhead()
    if (world.crossing.update(eventKind, dist, x, speed, dt))
      damage({ hunt: 'Brake for riders', chase: 'Outrun Krampus', car: 'Dodge the car' }[eventKind])
    el('app').classList.toggle('hunt', inHunt(eventKind, d))
    let panic = fork === 'cliff' && branch === danger && d > 214 && speed > 0
    enemies = enemies.filter((e) => {
      const ahead = e.at - dist,
        t = elapsed + e.at * 0.27
      if (phase !== 'play') return true
      const guard = e.kind === 3,
        item = e.kind >= 4
      const gift = e.kind === 2,
        ice = e.kind === 1
      const split = separation(e.at)
      const motion = e.motion * (split ? 0.55 : 1)
      const lateral = e.offset + sway(e.kind, t) * motion
      const dangerous = ice || (guard && speed < 15)
      if (ahead > 65) {
        e.mesh.visible = false
        return true
      }
      e.mesh.visible = true
      e.mesh.position.set(
        road(e.at) + lateral + Math.sign(e.offset) * split,
        item
          ? 1.55 + 0.25 * Math.sin(t * 3)
          : guard
            ? 0.18 * Math.abs(Math.sin(t * 6))
            : gift
              ? Math.abs(Math.sin(t * 4)) * 0.8
              : 0,
        -ahead,
      )
      e.mesh.rotation.y = -Math.atan(heading(e.at)) + (ice ? 0 : 0.25 * Math.cos(t * 2))
      e.mesh.rotation.z = ice ? 0 : gift ? 0.19 * Math.sin(t * 4) : 0.09 * Math.sin(t * 3)
      if (split && branch !== Math.sign(e.offset)) {
        if (ahead > 0) return true
        e.mesh.removeFromParent()
        return false
      }
      if (item) e.mesh.rotation.y += Math.sin(t * 3) * 0.65
      if (guard) {
        e.mesh.rotation.z = Math.sin(t * 6) * 0.11
        for (const foot of e.mesh.children) {
          if (foot.name === 'boot') foot.rotation.x = Math.sign(foot.position.x) * Math.cos(t * 6) * 0.66
        }
      }
      if (ahead > 2.65) {
        if (!dangerous) return true
        // Anticipate contact using the monster's motion and the sleigh's current turn.
        // This only drives the cockpit animation.
        const eta = (ahead - 2.65) / (speed * Math.cos(yaw))
        if (eta < 0.95) {
          const reach = held ? ahead : Math.min(ahead, 4.5 + speed * Math.abs(steer))
          const nose = x + Math.tan(yaw) * reach
          if (Math.abs(e.offset + sway(e.kind, t + eta) * motion - nose) < 1.56) panic = true
        }
        return true
      }
      const delta = lateral - x - Math.tan(yaw) * ahead
      if (ahead > 0 && Math.abs(delta) < 1.56) {
        if (item) {
          e.mesh.removeFromParent()
          if (e.kind === 4) bonus = 15
          else coffee = 15
          feedback(e.kind === 4 ? 'Double points · 15s' : 'Steady steering · 15s')
          cue(e.kind === 4 ? 'bell' : 'coffee')
        } else {
          world.burst(e.mesh.position.x, e.kind)
          if (dangerous) {
            e.mesh.removeFromParent()
            damage(ice ? 'Ice' : 'Too slow')
          } else {
            impact(e.kind)
            world.launch(e.mesh, delta)
            const points = valueOfTarget(e.kind, e.offset)
            smashed++
            longest = Math.max(longest, ++streak)
            score += points
            shake = 0.35
            speed *= 0.9
            feedback('+' + points + (streak >= 3 ? ' · ×2 streak!' : streak === 2 ? ' · Next smash ×2' : ' · Smash!'))
            cue('score')
          }
        }
        return false
      }
      if (ahead > 0) return true
      if (ice || guard) feedback('Dodged!', 'safe')
      else if (!item) streak = 0
      e.mesh.removeFromParent()
      return false
    })
    el('app').classList.toggle('panic', panic && phase === 'play')
    el('hud').dataset.distance = String(Math.floor(dist))
    el('score').textContent = String(score)
    el('speed').textContent = String(Math.round(speed * 3.6))
  }
  const hero = phase === 'intro'
  if (hero)
    for (const e of enemies) {
      e.mesh.position.z = dist - e.at
      if (innerWidth / innerHeight < 0.85) {
        if (e.offset === 0) e.mesh.position.z += 0.45
        else {
          e.mesh.position.z = -14
          e.mesh.position.x = Math.sign(e.offset) * Math.min(3.8, (innerWidth / innerHeight) * 7.7)
        }
      } else {
        e.mesh.position.x = e.offset
        if (e.offset > 0) e.mesh.position.z = -Math.max(11, (18 * innerHeight) / innerWidth)
        if (e.offset < 0) e.mesh.position.z = -Math.max(12, (16.5 * innerHeight) / innerWidth)
      }
      e.mesh.rotation.y = -0.16
    }
  world.fork(dist, fork, danger, choice)
  world.render(dist, x, hero, phase === 'paused' ? 0 : dt, phase === 'play' ? shake : 0, yaw, branch, drop)
  markTargets(hero)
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
  lift: 0,
  lewe: 0,
  lewy: 0,
  lewą: 0,
  lewo: 0,
  lewa: 0,
  lewej: 0,
  right: 1,
  ride: 1,
  prawy: 1,
  prawe: 1,
  prawą: 1,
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
  stoj: 4,
  stójcie: 4,
  brake: 4,
  stój: 4,
  zatrzymaj: 4,
  hamuj: 4,
  go: 5,
  run: 5,
  start: 5,
  jedź: 5,
  jedziemy: 5,
  ruszaj: 5,
  jedz: 5,
  jazda: 5,
  rusz: 5,
}
let speech: Speech | undefined
let stopMeter: (() => void) | undefined
function disconnect() {
  el('rear').classList.remove('talking')
  stopMeter?.()
  stopMeter = undefined
  const old = speech
  speech = undefined
  old?.abort()
  el('heard').hidden = true
  if (phase !== 'play') el('rear').hidden = true
  el('mic').setAttribute('aria-pressed', 'false')
  el('voice').querySelector('span')!.textContent =
    language.value === 'pl-PL' ? 'Włącz mikrofon' : 'Turn on mic'
  el('mic').classList.remove('on')
  el('mic').querySelector('span')!.textContent = language.value === 'pl-PL' ? 'Włącz mikrofon' : 'Turn on mic'
}
function connect(retry = false) {
  if (!Recognition) {
    el('start').hidden = false
    notice('Voice unavailable · use Chrome or tap the controls')
    return
  }
  const rec = (speech = new Recognition())
  rec.continuous = true
  rec.interimResults = true
  rec.lang = language.value
  const previous = new Map<number, number[]>()
  const pl = language.value === 'pl-PL'
  const listening = pl ? 'Słucham' : 'Listening'
  const status = (msg: string) => {
    if (speech !== rec) return
    if (phase !== 'play') {
      notice(msg)
      return
    }
    clearTimeout(responseTimer)
    el('heard').hidden = false
    el('heard').textContent = msg
    responseTimer = window.setTimeout(() => (el('heard').hidden = true), 1800)
  }
  rec.onstart = () => {
    if (speech !== rec) return
    el('start').hidden = true
    el('rear').hidden = false
    stopMeter ??= monitorMic(el('rear'))
    el('mic').classList.add('on')
    el('mic').setAttribute('aria-pressed', 'true')
    el('mic').querySelector('span')!.textContent = listening
    el('voice').querySelector('span')!.textContent = pl ? 'Powiedz „jedź”' : 'Say “go” to drive'
    if (phase === 'intro') el('notice').replaceChildren()
  }
  rec.onspeechstart = () => {
    if (speech === rec) el('rear').classList.add('talking')
  }
  rec.onspeechend = () => {
    if (speech === rec) el('rear').classList.remove('talking')
  }
  rec.onresult = (e) => {
    if (speech !== rec) return
    for (const index of previous.keys()) if (index >= e.results.length) previous.delete(index)
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const list =
        e.results[i]![0].transcript.toLowerCase()
          .match(/\p{L}+/gu)
          ?.filter((w) => Object.hasOwn(words, w)) ?? []
      if (!list.length) {
        if (e.results[i]!.isFinal) status(pl ? 'Powtórz?' : 'Again?')
        continue
      }
      // Interim results can be rewritten at the same index, even at the same length.
      const commands = list.map((word) => words[word]!)
      const prior = previous.get(i) ?? []
      for (let j = 0; j < commands.length; j++) {
        if (prior[j] !== commands[j]) drive(commands[j]!, list[j])
      }
      if (e.results[i]!.isFinal) previous.delete(i)
      else previous.set(i, commands)
    }
  }
  rec.onerror = (e) => {
    if (speech !== rec || e.error === 'no-speech') return
    disconnect()
    el('start').hidden = false
    notice(
      e.error === 'not-allowed'
        ? 'Microphone blocked · check browser permissions'
        : 'Voice unavailable · ' + e.error,
    )
  }
  rec.onend = () => {
    if (speech === rec) el('rear').classList.remove('talking')
    if (rec === speech) status(pl ? 'Łączenie…' : 'Reconnecting…')
    if (rec === speech)
      setTimeout(() => {
        if (rec === speech) connect(true)
      }, 60)
  }
  try {
    if (!retry) status(pl ? 'Zezwól na mikrofon…' : 'Allow microphone access…')
    rec.start()
  } catch {
    disconnect()
    el('start').hidden = false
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
  el('prompt').textContent = language.value === 'pl-PL' ? 'Powiedz' : 'Say'
  const enabled = !!speech
  disconnect()
  controls.forEach(
    (b, i) => (b.querySelector('span')!.textContent = (language.value === 'pl-PL' ? polish : labels)[i]!),
  )
  if (enabled) connect()
  language.blur()
}
