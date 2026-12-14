import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

let seed = 82
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const snow = 0xe6f6ff,
  black = 0x141128,
  red = 0xec1533
const matte = new T.MeshStandardMaterial({ flatShading: true, vertexColors: true })
const lit = new T.MeshBasicMaterial({ vertexColors: true })
const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1)
let group: T.Group
function shape(
  geo: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  light = false,
) {
  const m = new T.Mesh(geo, light ? lit : matte)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.userData.color = c
  group.add(m)
  return m
}
const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, l = false) =>
  shape(cube, c, x, y, z, w, h, d, l)
const orb = (c: number, x: number, y: number, z: number, r: number, l = false) =>
  shape(ball, c, x, y, z, r, r, r, l)
const cone = (c: number, x: number, y: number, z: number, r: number, h: number, top = 0, n = 7, l = false) =>
  shape(new T.CylinderGeometry(top, r, 1, n), c, x, y, z, 1, h, 1, l)
function stick(
  c: number,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  r: number,
  t = r,
) {
  const v = new T.Vector3(a - x, b - y, d - z)
  const m = cone(c, (x + a) / 2, (y + b) / 2, (z + d) / 2, r, v.length(), t, 5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
}
function bake() {
  const result = new T.Group()
  for (const mat of [matte, lit]) {
    const parts = group.children
      .filter((o) => (o as T.Mesh).material === mat)
      .map((o) => {
        const geo = (o as T.Mesh).geometry
        const g: T.BufferGeometry = geo.index ? geo.toNonIndexed() : geo.clone()
        o.updateMatrix()
        g.applyMatrix4(o.matrix)
        const colors = new Float32Array(g.attributes.position!.count * 3)
        const c = new T.Color(o.userData.color)
        for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
        g.setAttribute('color', new T.BufferAttribute(colors, 3))
        return g
      })
    if (parts.length) result.add(new T.Mesh(mergeGeometries(parts), mat))
  }
  return result
}
function monster(kind: number) {
  group = new T.Group()
  const ice = kind === 1,
    gift = kind === 2
  const body = ice ? 0x4feaff : snow
  if (gift) {
    box(0xc41139, 0, 0.81, 0, 1.8, 1.6, 1.55)
    box(red, 0, 1.58, 0, 2, 0.34, 1.74)
    box(0xffbf14, 0, 0.86, 0, 0.32, 1.8, 1.76)
    for (const s of [-1, 1]) box(0xffba12, 0.32 * s, 1.94, 0, 0.7, 0.25, 0.3).rotation.z = s * 0.48
  } else {
    orb(body, 0, 0.65, 0, 0.79)
    orb(body, 0, 1.52, 0, 0.65)
    orb(body, 0, 2.38, 0, 0.71)
    for (const y of [0.57, 1, 1.47])
      orb(ice ? 0x1278bc : black, 0, y, y === 0.57 ? 0.77 : y === 1 ? 0.7 : 0.63, 0.095)
    if (ice) {
      for (const s of [-1, 1]) {
        stick(0xd0ffff, 0.23 * s, 0.36, 0.78, 0.46 * s, 0.75, 0.66, 0.055, 0)
        stick(0xafffff, 0.38 * s, 1.28, 0.51, 0.51 * s, 1.68, 0.37, 0.067, 0)
        stick(0xcbffff, 0.41 * s, 2.7, 0.48, 0.15 * s, 2.92, 0.38, 0.04, 0)
      }
      for (let i = -2; i <= 2; i++)
        cone(0x71fbff, i * 0.255, 3, 0, 0.225, 1.6 - Math.abs(i) * 0.27, 0, 4).rotation.z = -i * 0.21
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          stick(0x38daff, 0.38 * s, 0.48 + i * 0.34, 0, s * (1.1 + i * 0.12), 0.9 + i * 0.42, 0, 0.28, 0)
    } else {
      cone(red, 0, 1.92, 0, 0.67, 0.26, 0.61, 12)
      box(red, 0.42, 1.54, 0.56, 0.27, 0.87, 0.15).rotation.z = 0.39
      box(0xffc33a, 0.54, 1.23, 0.57, 0.27, 0.085, 0.16).rotation.z = 0.39
      cone(black, 0.045, 2.9, 0, 0.87, 0.105, 0.87, 12).rotation.z = -0.13
      cone(black, 0.1, 3.23, 0, 0.52, 0.67, 0.59, 10).rotation.z = -0.13
      cone(red, 0.075, 3.045, 0, 0.544, 0.155, 0.56, 10).rotation.z = -0.13
      box(0xffbc28, 0.06, 3.05, 0.544, 0.21, 0.17, 0.04).rotation.z = -0.13
      stick(0xff6a00, 0, 2.36, 0.63, -0.31, 2.32, 1.21, 0.135, 0)
    }
  }
  const y = gift ? 1.14 : 2.51,
    z = gift ? 0.9 : 0.646
  for (const s of [-1, 1]) {
    const x = s * 0.27
    box(black, x, y, z, 0.42, 0.214, 0.094).rotation.z = s * 0.39
    box(ice ? 0x00ffff : 0xff3209, x, y - 0.02, z + 0.052, 0.29, 0.12, 0.028, true).rotation.z = s * 0.39
    box(ice ? 0xffffff : 0xffcf39, x, y - 0.025, z + 0.07, 0.175, 0.064, 0.02, true).rotation.z = s * 0.39
    if (!ice) {
      const b = gift ? 0.73 : 1.55
      stick(0x392137, s * 0.41, b, 0, s * 1.11, b + 0.36, 0, 0.102, 0.069)
      stick(0x392137, s * 1.11, b + 0.36, 0, s * 1.52, b + 0.97, 0.1, 0.077, 0.034)
      for (let i = 0; i < 3; i++)
        stick(
          0x392137,
          s * (1.24 + i * 0.1),
          b + 0.56 + i * 0.145,
          0.06,
          s * [1.16, 1.82, 1.57][i]!,
          b + [1.06, 1.01, 1.29][i]!,
          0.16,
          0.056,
          0.008,
        )
    }
  }
  for (let i = -4; i <= 4; i++) {
    const h = y - 0.39 + i * i * 0.008,
      d = gift ? 0.9 : 0.667 - i * i * 0.0073
    box(black, i * 0.096, h, d, 0.123, 0.19, 0.09).rotation.z = i * 0.16
    cone(snow, i * 0.096, h + (i % 2 ? 0.044 : -0.047), d + 0.051, 0.054, 0.096, 0, 4).rotation.z =
      i % 2 ? Math.PI : 0
  }
  const m = bake()
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 12),
    new T.MeshBasicMaterial({ color: 0x10122e, transparent: true, opacity: 0.46 }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.024
  shadow.scale.set(1.23, 0.77, 1)
  m.add(shadow)
  return m
}
// A continuous loop, with the same centreline for scenery, steering and collisions.
export function road(d: number) {
  const a = (d * Math.PI) / 160
  return 11 * (1 - Math.cos(2 * a)) + 4 * (1 - Math.cos(4 * a))
}
export function heading(d: number) {
  return (road(d + 1) - road(d - 1)) / 2
}
function district(city: boolean, offset: number) {
  group = new T.Group()
  box(0x899ac0, 0, -0.16, -20, 120, 0.24, 40)
  // Sample the ribbon at one metre intervals so adjacent blocks share exact edges.
  for (let i = 0; i < 40; i++) {
    box(0x34394d, 0, -0.05, -i - 0.5, 12, 0.1, 1)
    for (const s of [-1, 1]) {
      box(0xc8d7e9, 5.72 * s, 0.006, -i - 0.5, 0.09, 0.01, 1)
      if (city) box(0xb7c6d9, 7 * s, 0.08, -i - 0.5, 2, 0.16, 1)
    }
  }
  for (const s of [-1, 1]) {
    if (city) {
      for (let i = 0; i < 4; i++) {
        const z = -i * 10 - 5,
          floors = 2 + Math.floor(rand() * 5),
          h = floors * 3 + 0.4
        box([0x733848, 0x35426c, 0x47546c, 0x593e5f][Math.floor(rand() * 4)]!, s * 13, h / 2, z, 10, h, 9.8)
        box(0xc6deff, s * 13, h, z, 10.6, 0.44, 10)
        box(black, s * 11, h + 0.8, z, 1.3, 1.6, 1.4)
        for (let j = 0; j < floors; j++) {
          const y = j * 3 + 1.65
          box(0x171b35, s * 7.92, y + 1.26, z, 0.24, 0.14, 9.8)
          for (let k = -1; k <= 1; k++) {
            const on = rand() < 0.48
            const color = on ? (rand() < 0.8 ? 0xffbc68 : 0xffe6bf) : 0x12162d
            box(color, s * 7.975, y, z + k * 2.9, 0.065, 1.55, 1.36, on)
            box(black, s * 7.92, y, z + k * 2.9, 0.055, 1.55, 0.09)
            box(black, s * 7.92, y + 0.24, z + k * 2.9, 0.055, 0.09, 1.36)
            box(color, s * (13 + k * 2.8), y, z + 4.92, 1.35, 1.5, 0.06, on)
          }
        }
        for (let j = 0; j < 12; j++) {
          box(j % 2 ? snow : red, s * 7.46, 3.04, z - 4.4 + j * 0.8, 1.22, 0.16, 0.8).rotation.z = s * 0.32
          orb([0xff3355, 0xffcf73, 0x51e9bb][j % 3]!, s * 6.86, 2.77, z - 4.4 + j * 0.8, 0.085, true)
        }
      }
    } else {
      for (let i = 0; i < 28; i++) {
        const x = s * (7.8 + rand() * 19),
          z = -rand() * 40,
          h = 4 + rand() * 11
        box(0x311f36, x, 1, z, 0.45, 2, 0.45)
        for (let j = 0; j < 3; j++) {
          cone(0x123149, x, h * (0.33 + j * 0.212), z, h * (0.23 - 0.04 * j), h * 0.48)
          cone(0xb5c9e8, x, h * (0.393 + j * 0.212), z, h * (0.218 - 0.038 * j), h * 0.43)
        }
      }
      for (let i = 0; i < 20; i++)
        shape(ball, 0xccdeff, s * (6.85 + rand()), 0, -i * 2, 1.48, 0.36 + rand() * 0.63, 2)
    }
    for (let i = 0; i < 2; i++) {
      const x = s * 6.32,
        z = -i * 20 - 10
      if ((city || offset === 0) && s === (i ? 1 : -1)) {
        box(black, x, 3, z, 0.18, 6, 0.18)
        box(black, x - s * 0.96, 6, z, 2.12, 0.15, 0.19)
        box(black, x - s * 2, 5.92, z, 1.32, 0.22, 0.78)
        box(0xffe6a1, x - s * 2, 5.76, z, 1.12, 0.15, 0.68, true)
        for (let j = 0; j < 7; j++) box(j % 2 ? red : snow, x, 0.2 + j * 0.39, z, 0.22, 0.39, 0.22)
      } else if (!city) {
        box(black, x, 0.6, z, 0.13, 1.2, 0.13)
        box(0xf34c24, x, 1, z, 0.145, 0.22, 0.15, true)
      }
    }
  }
  const block = bake()
  for (const child of block.children) {
    const pos = (child as T.Mesh).geometry.attributes.position!
    for (let i = 0; i < pos.count; i++) {
      const d = offset - pos.getZ(i)
      const start = Math.floor(d / 10) * 10
      // Keep windows and awnings on the same flat wall throughout each bend.
      const bend =
        city && Math.abs(pos.getX(i)) > 6.7
          ? T.MathUtils.lerp(road(start), road(start + 10), (d - start) / 10)
          : road(d)
      pos.setX(i, pos.getX(i) + bend)
    }
  }
  return block
}
export function createWorld(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(55, 1, 0.08, 170)
  scene.fog = new T.FogExp2(0x182043, 0.026)
  scene.add(new T.HemisphereLight(0xb6cfff, 0x665994, 0.53))
  const rim = new T.DirectionalLight(0x779fff, 1.25)
  rim.position.set(4, 4, -5)
  scene.add(rim)
  const headlights = [-1, 1].map((side) => {
    const beam = new T.SpotLight(0xfff3dd, 51, 38, 0.51, 0.65, 1.35)
    scene.add(beam, beam.target)
    return { beam, side }
  })
  const blocks = Array.from({ length: 8 }, (_, i) => district(i >= 1 && i <= 4, i * 40))
  scene.add(...blocks)
  const lamps = Array.from({ length: 5 }, () => new T.PointLight(0xffa645, 125, 14, 1.7))
  scene.add(...lamps)
  group = new T.Group()
  for (let i = -10; i <= 10; i++) {
    const h = 10 + rand() * 20
    cone(0x554579, i * 12, h / 2, -99, 27, h)
    cone(0xfac4ef, i * 12, h * 0.8, -99, 11, h * 0.42)
  }
  const mountains = bake()
  scene.add(mountains)
  const models = [0, 1, 2].map(monster)
  const flakes = new Float32Array(1500)
  for (let i = 0; i < flakes.length; i += 3) flakes.set([rand() * 38 - 19, rand() * 16, -rand() * 26], i)
  const points = new T.BufferGeometry()
  points.setAttribute('position', new T.BufferAttribute(flakes, 3))
  const particles = new T.Points(
    points,
    new T.PointsMaterial({ color: 0xffffff, size: 0.048, transparent: true, opacity: 0.83 }),
  )
  scene.add(particles)
  function spawn(kind: number, offset: number, at: number) {
    const mesh = models[kind]!.clone()
    mesh.position.x = offset
    scene.add(mesh)
    return { mesh, kind, at, offset }
  }
  const debris = Array.from({ length: 64 }, () => {
    const mesh = new T.Mesh(
      new T.OctahedronGeometry(0.105),
      new T.MeshStandardMaterial({ flatShading: true }),
    )
    mesh.visible = false
    scene.add(mesh)
    return { mesh, v: new T.Vector3() }
  })
  const flying: { mesh: T.Group; v: T.Vector3; age: number }[] = []
  function launch(mesh: T.Group, delta: number) {
    mesh.children.at(-1)!.visible = false
    flying.push({ mesh, v: new T.Vector3((delta < 0 ? -1 : 1) * 8, 10, -7), age: 0 })
  }
  function burst(x: number, kind: number) {
    for (const { mesh, v } of debris) {
      mesh.visible = true
      mesh.position.set(x + rand() - 0.5, 1 + rand() * 0.65, -2.1 - rand())
      mesh.scale.set(0.4 + rand(), 1 + rand(), 0.6)
      mesh.material.color.set(kind === 1 ? 0x65edff : rand() < 0.34 ? red : kind === 2 ? 0xffce32 : snow)
      v.set(rand() * 15 - 7.5, rand() * 10 - 1, -rand() * 9)
    }
  }
  function render(dist: number, x: number, hero: boolean, dt: number, shake: number, yaw: number) {
    const w = innerWidth,
      h = innerHeight,
      mobile = w / h < 0.85
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    ) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
      renderer.setSize(w, h, false)
    }
    camera.aspect = w / h
    camera.fov = mobile ? (hero ? 72 : 85) : 55
    camera.setViewOffset(w, h, hero && !mobile ? -w * 0.19 : 0, h * (hero && mobile ? -0.076 : 0.035), w, h)
    const cx = road(dist) + x,
      slope = hero ? 0 : heading(dist + 3)
    const angle = Math.atan(slope) + yaw
    camera.position.set(cx, 1.92 + shake * (rand() - 0.5), 0)
    camera.rotation.y = -angle
    camera.rotation.z = hero ? 0 : Math.min(0.045, Math.max(-0.045, (heading(dist + 8) - slope) * 0.21))
    for (const { beam, side } of headlights) {
      beam.intensity = hero ? 23 : 51
      beam.position.set(cx + side * 0.9, 1.35, -0.3)
      beam.target.position.set(cx + side * 2.5 + Math.tan(angle) * 14, 0.65, -14)
    }
    blocks.forEach((block, i) => {
      const ahead = ((((i * 40 - dist + 80) % 320) + 320) % 320) - 80
      block.visible = ahead >= -52 && ahead < 110
      block.position.z = -ahead
    })
    lamps.forEach((lamp, i) => {
      const index = Math.floor((dist - 10) / 20) + i,
        d = index * 20 + 10
      lamp.position.set(road(d) + (index % 2 ? 4.32 : -4.32), 5.45, dist - d)
      lamp.intensity = d >= 0 && d % 320 < 200 ? 84 : 0
    })
    particles.position.x = cx
    for (let i = 1; i < flakes.length; i += 3) flakes[i] = (flakes[i]! + 16 - dt * 1.7) % 16
    points.attributes.position!.needsUpdate = true
    for (const { mesh, v } of debris)
      if (mesh.visible) {
        mesh.position.addScaledVector(v, dt)
        v.y -= dt * 21
        mesh.rotation.x += dt * 6
        if (mesh.position.y < 0) mesh.visible = false
      }
    for (const f of [...flying]) {
      f.age += dt
      f.mesh.position.addScaledVector(f.v, dt)
      f.v.y -= dt * 24
      f.mesh.rotation.x -= dt * 7
      f.mesh.rotation.z -= dt * f.v.x * 0.66
      if (f.age > 1.1) {
        f.mesh.removeFromParent()
        flying.splice(flying.indexOf(f), 1)
      }
    }
    renderer.render(scene, camera)
  }
  return { render, spawn, burst, launch }
}
