import * as T from 'three'
import { begin, box, bake, cone, orb, stick, black, snow } from './geometry'

export const loop = 320
export const splitStart = 200
export const splitLength = 80
export const road = (d: number) => {
  const a = (d * Math.PI) / 160
  return 11 * (1 - Math.cos(2 * a)) + 4 * (1 - Math.cos(4 * a))
}
export const heading = (d: number) => (road(d + 1) - road(d - 1)) / 2
export function separation(d: number) {
  const t = (d % loop) - splitStart
  return t <= 0 || t >= splitLength ? 0 : 8 * Math.sin((Math.PI * t) / splitLength) ** 2
}
export type Fork = 'scenic' | 'risk' | 'cliff'
export function bridge(side: number, broken: boolean) {
  begin()
  for (let i = 0; i < 80; i++) {
    if (broken && i >= 36 && i < 61) continue
    box(0x45495f, side * 3, -0.25, -i - 0.5, 6, 0.5, 1)
    for (const x of [0.2, 5.8]) {
      box(0xb7ccec, x * side, 0.01, -i - 0.5, 0.09, 0.015, 1)
      if (x < 1 && (i < 9 || i > 70)) continue
      box(0x7487a6, x * side, 0.63, -i - 0.5, 0.16, 0.17, 1)
      if (i % 4 === 0) {
        box(black, x * side, 0.3, -i, 0.21, 0.97, 0.22)
        orb(broken ? 0xff3117 : 0xffc859, x * side, 0.85, -i, 0.08, true)
      }
    }
    if (i % 10 === 0) {
      box(0x313451, 3 * side, -9, -i, 4, 17, 1.8)
      cone(0x37436b, side * 18, -13, -i, 11, 26)
      cone(snow, side * 18, -3.6, -i, 3.8, 8)
    }
  }
  if (broken) {
    for (let i = 0; i < 10; i++) {
      const x = (i + 0.5) * side * 0.6
      box(0x515164, x, -0.32, -36, 0.54, 0.52, 1 + (i % 3) * 0.65).rotation.x = i % 2 ? 0.2 : -0.5
    }
    for (const x of [0.2, 5.8]) {
      box(0xff2914, side * x, 1.4, -35, 0.22, 2.8, 0.22, true)
      box(0xffdb65, side * x, 2.87, -35, 0.43, 0.45, 0.43, true)
    }
  }
  if (side < 0) {
    for (let i = 0; i < 16; i++) {
      const h = 7 + 4 * Math.sin(i * 3.4),
        z = -i * 5
      cone(0x263957, -18, -9, z, 5, 21, 3)
      for (let j = 0; j < 3; j++) {
        cone(0x163248, -18, h * (0.3 + j * 0.24), z, h * (0.32 - 0.06 * j), h * 0.6)
        cone(snow, -18, h * (0.38 + j * 0.24), z, h * (0.3 - 0.06 * j), h * 0.54)
      }
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const h = (i % 3) * 3 + 5,
        z = -i * 11 - 6
      box(0x593858, 20, h / 2 - 9, z, 8, h + 18, 9)
      box(snow, 20, h, z, 8.5, 0.4, 9.5)
      for (let j = 1; j < h; j += 3)
        for (let k = -1; k <= 1; k++) {
          box(0xffbb60, 15.95, j, z + k * 2.7, 0.1, 1.3, 1.15, true)
          box(0xffd175, 20 + k * 2.4, j, z + 4.56, 1, 1.4, 0.15, true)
        }
    }
  }
  const mesh = bake()
  mesh.position.z = -200
  for (const child of mesh.children) {
    const pos = (child as T.Mesh).geometry.attributes.position!
    for (let i = 0; i < pos.count; i++) {
      const d = 200 - pos.getZ(i)
      pos.setX(i, pos.getX(i) + road(d) + side * separation(d))
    }
  }
  return mesh
}
export function sign(type: 'trees' | 'town' | 'skull' | 'danger', side: number) {
  begin()
  const c = type === 'skull' ? 0xff3635 : type === 'danger' ? 0xffba24 : 0x84ffdb
  box(0x111728, 0, 0, 0, 4.35, 2.25, 0.25)
  for (const s of [-1, 1]) {
    box(c, 0, s * 1.04, 0.14, 4.25, 0.075, 0.05, true)
    box(c, s * 2.08, 0, 0.14, 0.08, 2.1, 0.05, true)
  }
  const x = -side * 0.75
  box(c, side, 0, 0.2, 1.23, 0.17, 0.04, true)
  for (const s of [-1, 1])
    box(c, side * 1.35, s * 0.25, 0.2, 0.77, 0.17, 0.04, true).rotation.z = -side * s * 0.78
  if (type === 'trees') {
    for (const s of [-1, 1]) {
      cone(c, x + s * 0.36, 0, 0.17, 0.48, 1.24, 0, 4, true)
      box(c, x + s * 0.36, -0.58, 0.2, 0.13, 0.31, 0.06, true)
    }
  } else if (type === 'town') {
    box(c, x, -0.23, 0.2, 1.15, 0.88, 0.06, true)
    box(c, x, 0.18, 0.2, 0.88, 0.88, 0.07, true).rotation.z = 0.785
    box(black, x, -0.42, 0.27, 0.39, 0.56, 0.05, true)
  } else if (type === 'skull') {
    orb(c, x, 0.18, 0.18, 0.65, true)
    box(c, x, -0.41, 0.4, 0.82, 0.59, 0.09, true)
    for (const s of [-1, 1]) box(black, x + s * 0.28, 0.14, 0.8, 0.33, 0.32, 0.1, true).rotation.z = s * 0.3
    for (let i = -1; i <= 1; i++) box(black, x + i * 0.23, -0.64, 0.52, 0.082, 0.22, 0.07, true)
  } else {
    box(c, x, 0.25, 0.2, 0.35, 1, 0.04, true)
    box(c, x, -0.57, 0.2, 0.35, 0.32, 0.04, true)
  }
  const obj = bake()
  obj.position.set(road(201) + side * 3, 5.1, -201)
  return obj
}
export function junction(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  begin()
  const x = road(201)
  box(black, x, 6.41, -201, 14, 0.25, 0.35)
  for (const side of [-1, 1]) stick(black, x + side * 6.4, 0, -201, x + side * 6.4, 6.5, -201, 0.18)
  box(0x060817, x, -18, -240, 140, 1, 86)
  const frame = bake()
  const early = frame.clone()
  early.position.set(road(178) - road(201), 0, 23)
  const signal = new T.Mesh(new T.BoxGeometry(4, 0.13, 0.2), new T.MeshBasicMaterial({ color: 0xffe969 }))
  const routes = [-1, 1].map((side) => ({
    side,
    safe: bridge(side, false),
    broken: bridge(side, true),
    trees: sign('trees', side),
    town: sign('town', side),
    danger: sign('danger', side),
    skull: sign('skull', side),
  }))
  return (dist: number, type: Fork, danger: number, choice: number) => {
    signal.visible = !!choice
    signal.position.set(x + choice * 3, 3.8, -201)
    root.position.z = dist % loop
    root.visible = dist % loop > 100 && dist % loop < 295
    if (root.userData.key === type + danger) return
    root.userData.key = type + danger
    root.clear().add(frame, early, signal)
    for (const r of routes) {
      const hazard = r.side === danger
      const gap = type === 'cliff' && hazard
      const icon = gap ? r.skull : hazard && type === 'risk' ? r.danger : r.side < 0 ? r.trees : r.town
      const preview = icon.clone()
      preview.position.add(early.position)
      root.add(gap ? r.broken : r.safe, icon, preview)
    }
  }
}
