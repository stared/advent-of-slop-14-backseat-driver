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
