import * as T from 'three'
import { FINISH, ROCKS, roadCenter, VEHICLES } from '../config/constants'
import { getElevation, rampHeight, slopeAt, smooth } from '../config/routes'
import type { GameState } from '../state/gameState'
import { Parts } from './parts'
import { vario } from './vehicles'
import { trafficVehicle } from './traffic'
import { forkSlope } from '../config/forks'

export function createEntities(scene: T.Scene) {
  const bike = new T.Group()
  const { chassis, wheels, driver, bebe, flame } = vario()
  const shadow = new Parts().add(0x353145,0,0,0,1.08,.018,2.42,'tube').mesh(bike)
  bike.add(chassis)
  scene.add(bike)
  const rivals = VEHICLES.map((_,i) => trafficVehicle(i))
  rivals.forEach(v=>scene.add(v.root))
  const rock = new Parts().add(0x664755,0,.53,0,1.72,1.46,1.62,'ball')
    .add(0x986753,.42,.32,.26,.92,.85,.97,'ball').mesh()
  const rocks = ROCKS.map(() => rock.clone())
  scene.add(...rocks)

  function place(obj: T.Object3D, x: number, z: number, state: GameState, lift = 0) {
    obj.position.set(roadCenter(z)+x, getElevation(z,state)+lift, -z)
    obj.rotation.set(Math.atan(slopeAt(z,state)), -Math.atan(forkSlope(z,state.choices)), 0, 'YXZ')
  }
  function update(s: GameState) {
    const park = smooth(s.victoryTime / 1.7)
    // Turunan kurva saat melewati finis sama dengan kecepatan terakhir motor.
    const progress = Math.min(1,s.victoryTime / 1.7)
    const z = s.distance + 10 * (1 - (1-progress) ** Math.max(2,s.speed*.17))
    place(bike, s.x*(1-park), z, s)
    bike.rotation.y += park*.82
    const lift = s.altitude
    const jet = s.boost>0 && !s.won
    const ramp=rampHeight(z,s.x,s.rampX)
    const pitch = s.airborne ? Math.max(-.21,s.vy*.054) : ramp > 0 ? .115 : 0
    shadow.position.y = .033 + ramp
    shadow.scale.x = 1 - Math.min(.55,lift*.15)
    chassis.position.y = lift
    chassis.rotation.set(pitch,-s.lateralSpeed*.018*(1-park),s.roll*(1-park),'YXZ')
    driver.rotation.x = -.14 - (jet ? .25 : 0) + pitch*.5
    bebe.rotation.x = -.07 + (s.airborne ? .26 : jet ? -.26 : 0)
    bebe.rotation.z = -.1 + (s.airborne ? .13 : park*.27)
    flame.visible = jet
    wheels.forEach(wheel => wheel.rotation.x = -z/.305)
    s.rivals.forEach((r,i) => {
      const obj = rivals[i].root
      obj.visible = !s.won && (!r.diverted || Math.abs(r.x)>16) &&
        r.distance < FINISH && r.distance > z-1 && r.distance < z+145
      if (obj.visible) {
        place(obj,r.x,r.distance,s)
        rivals[i].update(s)
      }
    })
    ROCKS.forEach(([x,dist],i) => {
      const obj = rocks[i]
      obj.visible = dist>z-2 && dist<z+145
      if (obj.visible) place(obj,x,dist,s)
    })
  }
  return { update, bike }
}
