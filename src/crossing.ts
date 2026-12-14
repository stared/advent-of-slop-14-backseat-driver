import * as T from 'three'
import { coupe, flames, flash, spectralRider } from './props'
import { road, heading, loop, splitStart, splitLength } from './route'
import { cue } from './sound'
export type EventKind = 'hunt' | 'car' | 'chase'
// The bridges rejoin in the last stretch of pine forest on each lap.
const forestStart = splitStart + splitLength
const huntCrossing = forestStart + 33
export function inHunt(kind: EventKind, d: number) {
  return kind === 'hunt' && d >= forestStart && d < loop
}

export function createCrossing(scene: T.Scene) {
  const car = coupe(),
    fire = flames(),
    spark = flash()
  const horse = spectralRider()
  const riders = Array.from({ length: 5 }, () => horse.clone())
  const light = new T.PointLight(0x54ddff, 0, 16)
  scene.add(car, fire, spark, light, ...riders)
  let age = -1,
    hit = false
  function reset() {
    age = -1
    hit = false
    for (const item of [car, fire, spark, ...riders]) item.visible = false
    light.intensity = 0
  }
  reset()
  function update(kind: EventKind, dist: number, x: number, speed: number, dt: number) {
    const d = dist % loop
    const active = kind === 'hunt' ? inHunt(kind, d) : d >= 91 && d <= (kind === 'chase' ? 208 : 164)
    if (!active) {
      if (age >= 0) {
        reset()
        document.getElementById('rear')!.classList.remove('chased')
      }
      return false
    }
    if (age < 0) {
      age = 0
      cue(kind)
    }
    age += dt
    const t = age
    let crash = false
    if (kind === 'hunt') {
      light.position.set(road(huntCrossing), 4, d - huntCrossing)
      light.intensity = 110 * Math.max(0, Math.min(1, 5.3 - t))
      riders.forEach((r, i) => {
        const u = t - i * 0.66
        const cross = 10 * u - 11
        r.visible = Math.abs(cross) < 12
        if (!r.visible) return
        const at = huntCrossing + (i % 2) * 2
        const step = u * 12
        r.position.set(road(at) + cross, 0.08 + 0.17 * Math.abs(Math.sin(step)), d - at)
        r.rotation.z = 0.05 * Math.sin(step)
        r.children.forEach((leg, j) => {
          if (leg.name === 'leg') leg.rotation.z = Math.sin(step + (j % 2) * 2.8 + (j % 3) * 0.65) * 0.92
        })
        if (at - d > 0 && at - d < 3.4 && Math.abs(cross - x) < 2.8) crash = true
      })
    } else if (kind === 'car') {
      const at = 110 + t * 5 + Math.max(0, t - 2.7) ** 2 * 15
      const lateral = 5.1 - 5.5 * Math.min(1, t / 1.53)
      const z = d - at
      car.visible = t > 0.12 && t < 3.65
      car.position.set(road(at) + lateral, 0.15, z)
      car.rotation.y = -Math.atan(heading(at)) + 1.05 * Math.max(0, 1 - t / 1.85)
      for (const wing of car.children) {
        if (wing.name === 'wing')
          wing.rotation.z = Math.sign(wing.position.x) * 2.12 * Math.max(0, 1 - t / 1.65)
      }
      const burst = Math.max(0, 1 - Math.min(t, Math.abs(t - 3.65)) * 2.7)
      spark.visible = burst > 0
      spark.position.copy(car.position)
      spark.scale.setScalar(burst * 1.6)
      light.position.copy(car.position)
      light.position.y = 2.3
      light.intensity = burst * 550 + (car.visible ? 24 : 0)
      fire.visible = t > 0.15 && t < 5
      fire.position.set(road(Math.min(at, 142)) + lateral, 0, d - Math.min(at, 142))
      fire.rotation.y = -Math.atan(heading(Math.min(at, 142)))
      fire.scale.set(1, Math.min(1, 5 - t) * (0.9 + 0.16 * Math.sin(t * 35)), Math.min(1, t))
      crash = car.visible && z > -4.5 && z < 1 && Math.abs(lateral - x) < 2.1
    } else {
      const caught = t > 5 && speed < 16
      document.getElementById('rear')!.classList.toggle('chased', t < 5.4)
      if (caught && t < 5.4) crash = true
    }
    if (hit || !crash) return false
    hit = true
    return true
  }
  return { reset, update }
}
