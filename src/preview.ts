// Loaded only by the Playwright share-card capture.
import * as T from 'three'
import { spectralRider } from './props'

const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(1200, 630)
renderer.domElement.id = 'procession'
document.querySelector('#road')!.after(renderer.domElement)
const scene = new T.Scene()
const camera = new T.OrthographicCamera(0, 1200, 630, 0, 1, 1500)
camera.position.z = 800
scene.add(new T.HemisphereLight(0xbdeaff, 0x6a8bb5, 1.8))
const rim = new T.DirectionalLight(0x82eaff, 4)
rim.position.set(-2, 4, -2)
scene.add(rim)
const rider = spectralRider()
function place(x: number, y: number, size: number, step: number) {
  const horse = rider.clone()
  horse.scale.setScalar(size)
  horse.position.set(x, 630 - y, 0)
  horse.rotation.z = 0.08
  horse.children.forEach((leg, i) => {
    if (leg.name === 'leg') leg.rotation.z = Math.sin(step + (i % 2) * 2.8 + (i % 3) * 0.65) * 0.98
  })
  scene.add(horse)
}
place(652, 168, 24, 3.6)
place(770, 114, 21, 2.6)
place(905, 118, 24, 3.8)
place(1083, 188, 34, 2.8)
renderer.render(scene, camera)
