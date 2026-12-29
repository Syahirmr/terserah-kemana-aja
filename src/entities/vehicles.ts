import * as T from 'three'

import { scooter } from './bodywork'
import { Parts } from './parts'

const ink = 0x171b2b, silver = 0xadbccc, red = 0xf92e3e, glass = 0x27455c
const cream = 0xfff4d7, gold = 0xffac22, axle = Math.PI / 2

export function rider(passenger: boolean, bogo=false) {
  const p = new Parts(true)
  const shell = new Parts(true)
  const jacket = bogo ? 0x9a468a : passenger ? gold : 0x344e76
  const helmet = bogo ? 0xa2f1ed : passenger ? cream : red
  p.add(jacket,0,.31,0,.68,.8,.52,'round')
  p.add(ink,0,.71,0,.56,.27,.53,'tube')
  p.add(0x23304e,0,.018,0,.64,.26,.43,'round')
  shell.add(helmet,0,.9,0,.72,.72,.74,'round')
  shell.add(glass,0,.9,-.115,.737,.42,.62,'round')
  shell.add(0x9ce8ed,0,.97,-.39,.38,.05,.043)
  for (const side of [-1,1]) {
    p.add(silver,side*.35,.87,0,.12,.05,.12,'tube',0,0,axle)
    p.add(jacket,side*.34,.41,-.22,.19,.22,.59,'round',-.32)
    p.add(ink,side*.34,.33,-.48,.17,.16,.16,'round')
    p.add(0x23304e,side*.295,-.055,-.12,.249,.246,.54,'round',-.38)
    p.add(ink,side*.34,-.298,-.24,.19,.51,.19,'round',.27)
    p.add(cream,side*.34,-.49,-.25,.21,.15,.33,'round')
  }
  if (bogo) p.add(cream,0,1.08,-.3,.71,.08,.48,'round').add(ink,0,.91,-.33,.67,.48,.33,'round')
  if (passenger) {
    p.add(0xfa634d,0,.32,.245,.49,.56,.26,'round')
    p.add(0x932f45,0,.26,.34,.4,.2,.117,'round')
    for(const side of [-1,1])p.add(0xd83738,side*.2,.54,.065,.068,.09,.43,'round',.47)
    p.add(red,0,.96,.36,.105,.1,.035,'round')
    for (const side of [-1,1]) p.add(red,side*.065,.99,.36,.1,.095,.04,'round')
  }
  const root=new T.Group()
  p.mesh(root).userData.fabric=true
  shell.mesh(root)
  return root
}

export function vario(imported?:T.Group) {
  const chassis=new T.Group()
  const body=imported??scooter()
  chassis.add(body)
  const wheels:T.Object3D[]=[]
  body.traverse(o=>{if(/^Wheel(Front|Rear)$/.test(o.name))wheels.push(o)})
  const driver = rider(false), bebe = rider(true)
  body.updateMatrixWorld(true)
  function seat(z:number,base:number){
    const ray=new T.Raycaster(new T.Vector3(0,1.3,z),new T.Vector3(0,-1,0),0,.55)
    return ray.intersectObject(body,true)[0]?.point.y??base
  }
  driver.position.set(0,seat(-.21,1.02),-.21)
  bebe.position.set(0,seat(.47,1.1),.47)
  chassis.add(driver,bebe)
  const flame=new T.Mesh(new T.ConeGeometry(.135,.86,8),new T.MeshBasicMaterial({color:0x38ddff}))
  flame.position.set(.38,.45,1.45)
  flame.rotation.x=axle
  flame.material.color.multiplyScalar(7)
  flame.userData.emitter=true
  chassis.add(flame)
  return { chassis, wheels, driver, bebe, flame }
}
