import * as THREE from 'three'
import { FINISH, TRACK_WIDTH, roadCenter } from '../config/constants'
import { createEntities } from '../entities/entities'
import type { GameState } from '../state/gameState'

function buildTrack(scene: THREE.Scene) {
  const cube = new THREE.BoxGeometry()
  const material = new THREE.MeshLambertMaterial()
  const chunks: THREE.InstancedMesh[] = []
  const piece = new THREE.Object3D()
  const color = new THREE.Color()
  const edge = TRACK_WIDTH / 2
  const white = 0xfff4d8
  const ink = 0x282337
  const red = 0xef3d39
  const gold = 0xffc33f

  // Satu batch per ruas agar bagian jauh bisa dilewati oleh frustum culling.
  for (let start = -60; start <= FINISH + 60; start += 60) {
    const batch = new THREE.InstancedMesh(cube, material, 384)
    let count = 0
    function box(x: number, y: number, s: number, w: number, h: number, d: number,
      tint: number, yaw = 0) {
      piece.position.set(roadCenter(s) + x, y, -s)
      piece.rotation.y = yaw
      piece.scale.set(w, h, d)
      piece.updateMatrix()
      batch.setMatrixAt(count, piece.matrix)
      batch.setColorAt(count++, color.setHex(tint))
    }

    for (let s = start; s < start + 60; s += 3) {
      const slope = (roadCenter(s + 1.5) - roadCenter(s - 1.5)) / 3
      const yaw = -Math.atan(slope)
      const length = 3.12 * Math.hypot(1, slope)
      box(0, -0.16, s, TRACK_WIDTH + 1.2, 0.32, length, 0x505364, yaw)
      for (const side of [-1, 1]) {
        box(side * edge, 0.052, s, 0.62, 0.12, length, s % 6 ? red : white, yaw)
        box(side * (edge - 0.61), 0.01, s, 0.13, 0.012, length, gold, yaw)
        if (s % 9 === 0) box(side * 2, 0.012, s, 0.13, 0.012, 3.7, white, yaw)
        if (s % 12 === 0) {
          box(side * 6.87, 0.52, s, 0.19, 1.1, 0.24, ink)
          box(side * 6.87, 1.04, s, 0.24, 0.37, 0.29, gold)
        }
        if (s % 6 === 0) {
          const n = Math.sin(s * 5.34 + side * 34)
          const height = 4.2 + 3 * n + 2 * Math.sin(s / 15)
          box(side * (14 + n * 2), height / 2 - 0.45, s, 7, Math.max(1, height), 7,
            n > 0 ? 0xe28057 : 0xcc674d)
          box(side * (25 + n * 4), 3, s, 10, 14 + 10 * Math.cos(s / 11 + side), 12, 0xdb8064)
        }
      }
    }
    if (start === FINISH) {
      for (const side of [-1, 1]) box(side * edge, 3.1, FINISH, 0.54, 6.2, 0.56, ink)
      for (let i = 0; i < 20; i++) {
        for (let j = 0; j < 3; j++) {
          const tint = (i + j) % 2 ? ink : white
          box((i - 9.5) * 0.6, 0.024, FINISH + j * 0.6, 0.61, 0.02, 0.61, tint)
          box((i - 9.5) * 0.6, 5.2 + j * 0.6, FINISH, 0.61, 0.61, 0.53, tint)
        }
      }
    }
    batch.count = count
    batch.computeBoundingSphere()
    chunks.push(batch)
    scene.add(batch)
  }
  const ground = new THREE.Mesh(cube, new THREE.MeshLambertMaterial({ color: 0xe09865 }))
  ground.scale.set(180, 0.4, FINISH + 480)
  ground.position.set(0, -0.45, -FINISH / 2)
  scene.add(ground)
  return () => {
    chunks.forEach(batch => batch.dispose())
    cube.dispose()
    material.dispose()
    ground.material.dispose()
  }
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(65, 9 / 16, 0.12, 210)
  scene.background = new THREE.Color(0xffb280)
  scene.fog = new THREE.Fog(0xffb280, 26, 136)
  const light = new THREE.DirectionalLight(0xffead1, 2.12)
  light.position.set(-6, 10, 4)
  scene.add(new THREE.HemisphereLight(0xfff6f4, 0xffc1c9, 1.86), light)
  const sun = new THREE.Mesh(new THREE.CircleGeometry(12, 64),
    new THREE.MeshBasicMaterial({ color: 0xffed9c, fog: false }))
  scene.add(sun)
  const releaseTrack = buildTrack(scene)
  const entities = createEntities(scene)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  return {
    resize,
    draw(s: GameState) {
      entities.update(s)
      const menu = s.phase === 'MENU'
      const z = s.distance
      const x = roadCenter(z)
      const slope = (roadCenter(z + 8) - x) / 8
      const shake = reducedMotion.matches ? 0 : s.shake
      const behind = menu ? 6.1 : 6.7
      const offset = menu ? 1.45 : s.x * 0.84
      camera.position.set(x + offset - slope * behind + shake * Math.sin(s.time * 114),
        (menu ? 2.95 : 3.8) + shake * 0.6 * Math.sin(s.time * 95), behind - z)
      camera.lookAt(x + slope * 9 + (menu ? -1.85 : s.x * 0.69), menu ? 0.8 : 0.16, -z - 9)
      sun.position.set(x + slope * 115 - (menu ? 23 : 0), 11, -z - 115)
      sun.quaternion.copy(camera.quaternion)
      renderer.render(scene, camera)
    },
    dispose() {
      releaseTrack()
      entities.dispose()
      sun.geometry.dispose()
      sun.material.dispose()
      scene.clear()
      renderer.dispose()
    },
  }
}
