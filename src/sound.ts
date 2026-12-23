let audio: AudioContext | undefined
export function unlockSound() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

// Layer a blunt low-frequency impact with short brittle fractures and falling shards.
export function impact(kind: number) {
  if (!audio || audio.state !== 'running') return
  const rate = audio.sampleRate
  const buffer = audio.createBuffer(2, Math.ceil(rate * 1.45), rate)
  const noise = () => Math.random() * 2 - 1
  for (let side = 0; side < 2; side++) {
    const out = buffer.getChannelData(side)
    let low = 0,
      last = 0
    for (let i = 0; i < rate * 0.54; i++) {
      const t = i / rate,
        n = noise()
      low += 0.055 * (n - low)
      out[i] = Math.tanh(
        2.4 * Math.exp(-t * 13) * (low * 2 + 0.44 * Math.sin(300 * t + 8 * (1 - Math.exp(-54 * t)))) +
          (n - last) * 0.42 * Math.exp(-t * (kind === 1 ? 29 : 52)),
      )
      last = n
    }
    const ice = kind === 1
    for (let k = 0; k < (ice ? 148 : 22); k++) {
      const at = Math.floor(rate * (0.008 + Math.pow(Math.random(), 2.6) * (ice ? 1.12 : 0.17)))
      const freq = (ice ? 1600 : 260) + Math.random() * (ice ? 8300 : 900)
      const decay = 24 + Math.random() * 105
      const amp = (ice ? 0.21 : 0.12) / (1 + (at / rate) * 4)
      for (let j = 0; j < rate * 0.19; j++) {
        const t = j / rate,
          angle = t * freq * 2 * Math.PI
        out[at + j] =
          out[at + j]! +
          amp * Math.exp(-decay * t) * (noise() + Math.sin(angle) * 0.69 + Math.sin(angle * 1.37) * 0.4)
      }
    }
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]!)
  }
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.connect(audio.destination)
  source.start()
}

// Analyse locally without connecting the microphone to the speakers.
export function monitorMic(mirror: HTMLElement) {
  unlockSound()
  const context = audio
  if (!context || !navigator.mediaDevices?.getUserMedia) return
  let closed = false
  let stream: MediaStream | undefined
  let frame = 0
  function stop() {
    closed = true
    cancelAnimationFrame(frame)
    stream?.getTracks().forEach((track) => track.stop())
    mirror.style.removeProperty('--level')
    mirror.classList.remove('audible')
  }
  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((input) => {
      stream = input
      if (closed) return stop()
      input.getAudioTracks()[0]!.onended = stop
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      context.createMediaStreamSource(input).connect(analyser)
      const samples = new Float32Array(analyser.fftSize)
      let level = 0
      function update() {
        analyser.getFloatTimeDomainData(samples)
        let energy = 0
        for (const sample of samples) energy += sample * sample
        const db = 10 * Math.log10(energy / samples.length + 1e-10)
        level = Math.max(level * 0.88, Math.min(1, (db + 58) / 50))
        mirror.style.setProperty('--level', level.toFixed(2))
        mirror.classList.toggle('audible', level > 0.26)
        frame = requestAnimationFrame(update)
      }
      update()
    })
    .catch(stop)
  return stop
}

// Horn calls, a rising electric whine, bells and the approaching growl.
export function cue(kind: 'hunt' | 'chase' | 'car' | 'bell' | 'coffee' | 'score') {
  if (!audio || audio.state !== 'running') return
  const notes = {
    score: [659, 988],
    hunt: [110, 165, 220],
    chase: [74, 63, 52],
    car: [125, 196, 392],
    bell: [880, 1320, 1760],
    coffee: [523, 659, 784],
  }[kind]
  notes.forEach((freq, i) => {
    const ctx = audio!
    const start = ctx.currentTime + i * (kind === 'hunt' ? 0.34 : 0.105)
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = kind === 'chase' ? 'sawtooth' : kind === 'hunt' ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(freq, start)
    if (kind === 'car' || kind === 'chase')
      osc.frequency.exponentialRampToValueAtTime(freq * (kind === 'car' ? 6 : 0.5), start + 1)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(kind === 'hunt' ? 0.16 : 0.057, start + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 1.6)
  })
}
