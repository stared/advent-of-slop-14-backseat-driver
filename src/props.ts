import * as T from 'three'
import { begin, shape, box, stick, orb, cone, bake, snow, red, black, ball } from './geometry'

const gold = 0xffbd30,
  cyan = 0x5cfaff,
  steel = 0x889cbe
const sides = [-1, 1]
export function soldier() {
  begin()
  for (const s of sides) {
    cone(red, s * 0.79, 1.64, 0, 0.2, 1.13, 0.21)
    cone(gold, s * 0.79, 2.13, 0, 0.28, 0.22, 0.28)
    orb(snow, s * 0.79, 1.03, 0, 0.21)
  }
  cone(red, 0, 1.66, 0, 0.63, 1.24, 0.61, 10)
  cone(black, 0, 1.3, 0, 0.65, 0.19, 0.65, 10)
  box(gold, 0, 1.3, 0.65, 0.32, 0.2, 0.08)
  for (let j = 0; j < 3; j++) box(gold, 0, 1.59 + 0.19 * j, 0.6, 0.77, 0.07, 0.07)
  cone(0xf2bc96, 0, 2.63, 0, 0.58, 0.97, 0.58, 10)
  for (const s of sides) {
    orb(snow, s * 0.54, 2.63, 0, 0.21)
    box(black, s * 0.23, 2.78, 0.53, 0.27, 0.15, 0.07).rotation.z = s * 0.32
    orb(0xff3514, s * 0.21, 2.76, 0.58, 0.065, true)
    box(black, s * 0.24, 2.51, 0.59, 0.49, 0.11, 0.08).rotation.z = s * 0.24
  }
  box(red, 0, 2.63, 0.65, 0.12, 0.25, 0.19)
  box(black, 0, 2.31, 0.61, 0.59, 0.26, 0.06)
  for (let i = -2; i <= 2; i++) box(snow, i * 0.11, 2.31, 0.65, 0.09, 0.19, 0.04)
  cone(black, 0, 3.49, 0, 0.63, 1.04, 0.71, 10)
  cone(gold, 0, 3.05, 0, 0.68, 0.13, 0.68, 10)
  cone(gold, 0, 3.98, 0, 0.74, 0.12, 0.74, 10)
  box(gold, 0, 3.53, 0.67, 0.34, 0.34, 0.09, true).rotation.z = 0.785
  const body = bake()
  for (const s of sides) {
    begin()
    box(0x243167, 0, -0.59, 0, 0.49, 1.2, 0.56)
    box(black, 0, -0.99, 0.08, 0.54, 0.42, 0.81)
    const foot = bake()
    foot.name = 'boot'
    foot.position.set(s * 0.29, 1.2, 0)
    body.add(foot)
  }
  return body
}
export function pickup(coffee: boolean) {
  begin()
  if (coffee) {
    cone(0xb72831, 0, 0, 0, 0.46, 1.05, 0.64, 10)
    cone(snow, 0, 0.54, 0, 0.69, 0.15, 0.69, 10)
    cone(0x321613, 0, 0.624, 0, 0.58, 0.025, 0.58, 10)
    shape(new T.TorusGeometry(0.35, 0.099, 5, 9), snow, 0.65, 0.01, 0, 1, 1, 1)
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        stick(
          snow,
          s * 0.21 + Math.sin(i * 2) * 0.07,
          0.75 + i * 0.17,
          0,
          s * 0.21 + Math.sin(i * 2 + 2) * 0.07,
          0.92 + i * 0.17,
          0,
          0.055,
          0.04,
        )
      }
    shape(ball, 0xffd081, 0, 0.04, 0.56, 0.18, 0.3, 0.06, true).rotation.z = -0.42
    box(0x502115, 0, 0.04, 0.625, 0.04, 0.44, 0.03).rotation.z = -0.42
  } else {
    shape(new T.TorusGeometry(0.2, 0.07, 5, 8), gold, 0, 0.76, 0, 1, 1, 1, true)
    cone(gold, 0, 0.04, 0, 0.61, 1.06, 0.36, 9)
    cone(0xff9f14, 0, -0.52, 0, 0.86, 0.31, 0.59, 9)
    cone(0xffe68b, 0, -0.68, 0, 0.87, 0.1, 0.87, 9, true)
    orb(gold, 0, -0.75, 0, 0.21, true)
    cone(red, 0, 0.32, 0, 0.51, 0.15, 0.46, 9)
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7
    shape(
      new T.OctahedronGeometry(0.07),
      coffee ? 0xffcab9 : 0xffe15a,
      1.17 * Math.cos(a),
      1.2 * Math.sin(a),
      0,
      1,
      2,
      1,
      true,
    )
  }
  return bake()
}

// A wedge-shaped electric coupe with an exposed turbine and cable loops.
export function coupe() {
  begin()
  box(black, 0, 0.53, 0, 2.48, 0.48, 5.1)
  box(0xbfcfe8, 0, 0.89, 0, 2.63, 0.48, 5.28)
  box(0x15243e, 0, 1.33, -0.1, 2.34, 0.66, 2.63)
  box(snow, 0, 1.69, 0, 2.36, 0.1, 2.58)
  box(0x203050, 0, 1.35, -1.47, 2.26, 0.77, 0.15).rotation.x = 0.74
  box(black, 0, 1.14, 2.11, 2.3, 0.32, 0.92)
  box(0x172137, 0, 0.9, 2.66, 2.56, 0.36, 0.1)
  box(0xffe5a5, 0, 0.87, 2.73, 0.46, 0.23, 0.05, true)
  for (const s of sides) {
    for (const z of [-1.67, 1.67]) {
      stick(black, 1.11 * s, 0.51, z, 1.37 * s, 0.51, z, 0.51)
      stick(steel, 1.37 * s, 0.51, z, 1.4 * s, 0.51, z, 0.31)
    }
    box(black, s * 0.83, 1.55, 2.16, 0.64, 0.65, 0.88).rotation.x = 0.33
    for (let i = 0; i < 4; i++) box(steel, s * 0.83, 1.44 + i * 0.12, 2.58 - i * 0.04, 0.65, 0.04, 0.08)
    for (let i = 0; i < 3; i++)
      box(i === 2 ? 0xff8d11 : 0xff2411, s * (0.49 + i * 0.28), 0.93, 2.74, 0.23, 0.2, 0.04, true)
    box(cyan, 1.33 * s, 1.12, 0, 0.065, 0.067, 4.96, true)
    box(cyan, s * 0.64, 0.51, 2.65, 1.27, 0.045, 0.04, true)
    for (let j = 0; j < 4; j++)
      box(0x93f6ff, s * 0.83, 1.44 + j * 0.12, 2.63 - j * 0.04, 0.47, 0.03, 0.03, true)
    stick(steel, s * 1.17, 1.68, -1.2, s * 1.17, 1.08, -1.84, 0.07)
    stick(steel, s * 1.17, 1.68, 1.2, s * 1.17, 1.08, 1.86, 0.07)
    box(black, s * 1.16, 1.38, 0, 0.09, 0.64, 0.085)
  }
  cone(steel, 0, 1.52, 2.12, 0.34, 0.6, 0.32)
  cone(cyan, 0, 1.84, 2.12, 0.25, 0.12, 0.25, 8, true)
  const vehicle = bake()
  for (const side of sides) {
    begin()
    box(0x90a7c3, 0, -0.59, 0, 0.1, 0.54, 1.97)
    box(0x1e3046, 0, -0.24, 0, 0.095, 0.48, 1.97)
    box(cyan, 0, -0.86, 0, 0.115, 0.05, 1.97, true)
    const wing = bake()
    wing.position.set(side * 1.22, 1.69, -0.1)
    wing.name = 'wing'
    vehicle.add(wing)
  }
  return vehicle
}
export function spectralRider() {
  begin()
  const iron = 0x3e536e,
    frost = 0x92eaff
  shape(ball, iron, 0, 1.49, 0, 1.42, 0.59, 0.51)
  stick(iron, 0.85, 1.53, 0, 1.36, 2.55, 0, 0.48, 0.31)
  shape(ball, 0x9caecc, 1.69, 2.43, 0, 0.58, 0.3, 0.28).rotation.z = -0.42
  for (const s of sides) {
    cone(iron, 1.37, 2.85, s * 0.16, 0.115, 0.39)
    orb(cyan, 1.69, 2.55, s * 0.25, 0.082, true)
    stick(iron, -1, 1.66, 0, -2.36, 1.17, s * 0.18, 0.24, 0.02)
    stick(black, -0.08, 2.14, s * 0.39, 0.36, 1.15, s * 0.57, 0.19, 0.125)
    stick(iron, 0.25, 2.88, s * 0.41, 0.96, 2.36, s * 0.28, 0.16, 0.12)
    stick(frost, 0.95, 2.36, s * 0.28, 1.48, 2.33, s * 0.3, 0.03)
  }
  for (let j = 0; j < 4; j++) stick(0x285979, 0.08, 2.96, 0, -2.5, 2.18 - j * 0.29, 0.11, 0.32, 0.01)
  cone(iron, 0, 2.49, 0, 0.34, 1, 0.62)
  for (let i = 0; i < 4; i++) box(steel, 0, 2.27 + i * 0.19, 0.39, 0.79 + i * 0.05, 0.09, 0.18)
  orb(black, 0.1, 3.38, 0, 0.43)
  for (let i = -2; i <= 2; i++) cone(frost, 0.11 + i * 0.16, 3.86, 0, 0.11, 0.82 - 0.16 * Math.abs(i), 0, 4)
  box(0xb4d0e0, 0.32, 3.36, 0.22, 0.45, 0.52, 0.33)
  box(cyan, 0.38, 3.41, 0.4, 0.36, 0.08, 0.04, true)
  const horse = bake()
  for (const s of sides)
    for (const end of sides) {
      begin()
      stick(iron, 0, 0, 0, 0.17, -0.66, 0, 0.21, 0.105)
      stick(frost, 0.17, -0.66, 0, -0.07, -1.29, 0, 0.11, 0.074)
      box(cyan, -0.07, -1.31, 0, 0.24, 0.15, 0.23, true)
      const leg = bake()
      leg.position.set(end * 0.92, 1.4, s * 0.26)
      leg.name = 'leg'
      horse.add(leg)
    }
  return horse
}

export function flames() {
  begin()
  for (const s of sides)
    for (let i = 0; i < 22; i++) {
      const h = 0.24 + 0.38 * Math.abs(Math.sin(i * 17))
      cone(0xff5214, s * 1.04, h / 2, i * 0.45, 0.31, h, 0, 5, true)
      box(0xffcc37, s * 1.04, 0.09, i * 0.45, 0.52, 0.08, 0.56, true)
    }
  return bake()
}
export function flash() {
  begin()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const p = shape(
      new T.OctahedronGeometry(1),
      i % 2 ? 0xa9ffff : 0x288bff,
      Math.sin(a) * 1.6,
      1 + Math.cos(a),
      0,
      0.13,
      2.4,
      0.15,
      true,
    )
    p.rotation.z = -a
  }
  shape(new T.TorusGeometry(2.4, 0.095, 6, 12), cyan, 0, 1.2, 0, 1, 1, 1, true)
  orb(0xedffff, 0, 1.2, 0, 1.48, true)
  return bake()
}
