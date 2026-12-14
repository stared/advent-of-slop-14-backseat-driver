import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

let seed = 82
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
export const snow = 0xe6f6ff,
  black = 0x141128,
  red = 0xec1533
const matte = new T.MeshStandardMaterial({ flatShading: true, vertexColors: true })
const lit = new T.MeshBasicMaterial({ vertexColors: true })
export const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1)
let group: T.Group
export function shape(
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
export const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, l = false) =>
  shape(cube, c, x, y, z, w, h, d, l)
export const orb = (c: number, x: number, y: number, z: number, r: number, l = false) =>
  shape(ball, c, x, y, z, r, r, r, l)
export const cone = (
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  top = 0,
  n = 7,
  l = false,
) => shape(new T.CylinderGeometry(top, r, 1, n), c, x, y, z, 1, h, 1, l)
export function stick(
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
export function bake() {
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
export function begin() {
  group = new T.Group()
}
