import * as T from 'three'

import { Parts } from './parts'

const ink = 0x171b2b, silver = 0xadbccc, red = 0xf92e3e, glass = 0x27455c
const cream = 0xfff4d7, gold = 0xffac22, axle = Math.PI / 2

export function rider(passenger: boolean, bogo=false) {
  const p = new Parts()
  const jacket = bogo ? 0x9a468a : passenger ? gold : 0x344e76
  const helmet = bogo ? 0xa2f1ed : passenger ? cream : red
  p.add(jacket,0,.31,0,.68,.8,.52,'ball')
  p.add(ink,0,.71,0,.56,.27,.53,'tube')
  p.add(helmet,0,.9,0,.72,.72,.74,'round')
  p.add(glass,0,.9,-.115,.737,.42,.62,'round')
  p.add(0x9ce8ed,0,.97,-.39,.38,.05,.043)
  for (const side of [-1,1]) {
    p.add(silver,side*.35,.87,0,.12,.05,.12,'tube',0,0,axle)
    p.add(jacket,side*.34,.41,-.22,.19,.22,.59,'round',-.32)
    p.add(ink,side*.34,.33,-.48,.17,.16,.16,'ball')
    p.add(0x23304e,side*.31,-.07,-.13,.21,.25,.54,'round',-.38)
    p.add(ink,side*.34,-.29,-.24,.18,.42,.18,'tube',.27)
    p.add(cream,side*.34,-.49,-.25,.21,.13,.33,'ball')
  }
  if (bogo) p.add(cream,0,1.08,-.3,.71,.08,.48,'round').add(ink,0,.91,-.33,.67,.48,.33,'round')
  if (passenger) {
    p.add(0xfa634d,0,.32,.23,.48,.52,.21,'ball')
    p.add(0x932f45,0,.26,.335,.34,.16,.06)
    p.add(red,0,.96,.36,.105,.1,.035,'ball')
    for (const side of [-1,1]) p.add(red,side*.065,.99,.36,.1,.095,.04,'round')
  }
  return p.mesh()
}

export function vario() {
  const chassis = new T.Group()
  const p = new Parts()
  p.add(ink,0,.4,0,.62,.16,1.45)
    .add(red,0,.68,.38,.75,.54,1.35,'ball',-.12)
    .add(0x99223e,0,.6,.58,.65,.32,.83,'ball')
    .add(ink,0,.94,.2,.69,.23,1.46,'round',-.07)
    .add(red,0,.84,-.75,.76,.94,.55,'ball',.28)
    .add(glass,0,1.19,-.86,.57,.39,.18,'ball',-.35)
    .add(ink,0,1.28,-.7,1.02,.085,.095)
    .add(ink,0,.55,1.02,.4,.18,.06,'box',-.17)
    .add(cream,0,.55,1.055,.27,.035,.01)
    .add(ink,.38,.39,.69,.23,.71,.23,'tube',axle-.18)
    .add(silver,.38,.45,1.03,.21,.08,.21,'tube',axle)
    .add(ink,.38,.45,1.08,.13,.04,.13,'tube',axle)
  for (const side of [-1,1]) {
    p.add(red,side*.307,.74,.39,.14,.27,1.02,'box',-.17)
      .add(cream,side*.383,.75,.4,.016,.067,.74,'box',-.19)
      .add(0xfff6ab,side*.185,.95,-.972,.31,.14,.075,'box',0,0,side*.28)
      .add(0xff2642,side*.155,.815,1.018,.33,.153,.11,'box',0,0,side*.26)
      .add(0xffbc59,side*.16,.826,1.078,.24,.047,.016,'box',0,0,side*.26)
      .add(ink,side*.44,1.39,-.76,.04,.3,.04,'tube',0,0,-side*.44)
      .add(glass,side*.53,1.54,-.76,.21,.14,.077,'ball')
      .add(silver,side*.11,.54,-.81,.05,.59,.05,'tube',.14)
  }
  p.mesh(chassis)
  const wheels = [-.83,.79].map(z => {
    const wheel = new Parts().add(ink,0,0,0,.61,.18,.61,'tube',0,0,axle)
      .add(silver,0,0,0,.42,.19,.42,'tube',0,0,axle)
      .add(glass,0,0,0,.35,.195,.35,'tube',0,0,axle)
    for (let i=0;i<3;i++) wheel.add(0xe5b259,0,0,0,.2,.4,.034,'box',i*Math.PI/3)
    const mesh = wheel.mesh(chassis)
    mesh.position.set(0,.305,z)
    return mesh
  })
  const driver = rider(false), bebe = rider(true)
  driver.position.set(0,1.02,-.21)
  bebe.position.set(0,1.1,.47)
  chassis.add(driver,bebe)
  const flame=new T.Mesh(new T.ConeGeometry(.135,.86,8),new T.MeshBasicMaterial({color:0x38ddff}))
  flame.position.set(.38,.45,1.45)
  flame.rotation.x=axle
  flame.material.color.multiplyScalar(7)
  flame.userData.emitter=true
  chassis.add(flame)
  return { chassis, wheels, driver, bebe, flame }
}
