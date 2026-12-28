import * as THREE from 'three'
import { BIKE, RIVAL, RIVAL_COLORS, ROCK, ROCKS, roadCenter } from '../config/constants'
import type { GameState } from '../state/gameState'

export function createEntities(scene: THREE.Scene) {
  const cube = new THREE.BoxGeometry()
  const helmet = new THREE.SphereGeometry(0.425, 20, 14)
  const palette = new Map<number, THREE.MeshLambertMaterial>()
  function part(parent: THREE.Group, color: number, x: number, y: number, z: number,
    w: number, h: number, d: number, geometry: THREE.BufferGeometry = cube) {
    let material = palette.get(color)
    if (!material) {
      material = new THREE.MeshLambertMaterial({ color })
      palette.set(color, material)
    }
    const mesh = new THREE.Mesh(geometry, material)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  const bike = new THREE.Group()
  const body = new THREE.Group()
  bike.add(body)
  scene.add(bike)
  const ink = 0x202136
  part(bike, 0x333342, 0, 0.018, 0, 1.2, 0.01, 2.5)
  part(body, ink, 0, 0.29, 0, 0.47, 0.55, 2)
  part(body, 0xf62b37, 0, 0.72, 0, BIKE.width, 0.72, BIKE.length)
  part(body, ink, 0, 1.1, 0, 0.85, 0.13, 1.58)
  part(body, 0xffd769, 0, 0.85, 1.11, 0.7, 0.17, 0.05)
  part(body, ink, 0, 0.53, 1.12, 0.52, 0.19, 0.05)
  part(body, ink, 0, 1.28, -0.84, 1.46, 0.12, 0.16)
  for (const z of [-0.52, 0.5]) {
    const front = z < 0
    part(body, front ? 0x3a4261 : 0xffab21, 0, 1.44, z, 0.76, 0.68, 0.7)
    part(body, front ? 0xff3839 : 0xfff4d8, 0, front ? 2.1 : 1.96, z, 1, 1, 1, helmet)
    part(body, ink, 0, front ? 1.99 : 1.85, z - 0.1, 1.02, 0.52, 0.94, helmet)
  }
  const rivals = RIVAL_COLORS.map(color => {
    const box = new THREE.Group()
    part(box, 0x303144, 0, 0.09, 0, RIVAL.width, 0.17, RIVAL.length)
    part(box, color, 0, 0.94, 0, RIVAL.width, 1.55, RIVAL.length)
    scene.add(box)
    return box
  })
  for (const [x, z] of ROCKS) {
    const rock = new THREE.Group()
    part(rock, 0x72483f, 0, 0.63, 0, ROCK.width, 1.26, ROCK.length)
    place(rock, x, z)
    scene.add(rock)
  }

  function place(object: THREE.Group, x: number, s: number) {
    object.position.set(roadCenter(s) + x, 0, -s)
    object.rotation.y = -Math.atan(roadCenter(s + 0.5) - roadCenter(s - 0.5))
  }

  return {
    update(state: GameState) {
      place(bike, state.x, state.distance)
      body.rotation.z = state.roll
      body.rotation.y = -state.lateralSpeed * 0.018
      state.rivals.forEach((r, i) => {
        const box = rivals[i]
        box.visible = r.distance > state.distance - 2 && r.distance < state.distance + 160
        place(box, r.x, r.distance)
      })
    },
    dispose() {
      cube.dispose()
      helmet.dispose()
      palette.forEach(material => material.dispose())
    },
  }
}
