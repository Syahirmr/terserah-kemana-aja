import * as T from 'three'
import { Parts } from './parts.ts'

const ink=0x161929, silver=0xbac5cb, red=0xe61c35, glass=0x203449, axle=Math.PI/2

// Profil samping di bidang YZ. Sumbu panjang menghadap -Z.
function fairing(profile:T.Shape,width:number,r:number){
  return new T.ExtrudeGeometry(profile,{depth:width-2*r,bevelSegments:3,
    bevelThickness:r,bevelSize:r,curveSegments:6}).translate(0,0,r-width/2).rotateY(axle)
}
function rail(p:Parts,color:number,r:number,path:number[][]) {
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
  p.add(color,0,0,0,1,1,1,new T.TubeGeometry(curve,10,r,8))
}
export function scooter(detail=false) {
  const root=new T.Group(), p=new Parts(true)
  const tail=new T.Shape()
  tail.moveTo(-.95,.89).quadraticCurveTo(-.8,.55,-.25,.48)
    .lineTo(.25,.41).quadraticCurveTo(.41,.85,.08,.86).lineTo(-.95,.96).closePath()
  const nose=new T.Shape()
  nose.moveTo(.49,.42).quadraticCurveTo(.76,.65,1.02,.84)
    .quadraticCurveTo(.98,1.13,.68,1.25).lineTo(.51,.97).lineTo(.37,.43).closePath()
  const seat=new T.Shape()
  seat.moveTo(-.82,.99).quadraticCurveTo(-.56,1.11,-.24,1.03)
    .quadraticCurveTo(.4,.96,.31,.9).lineTo(-.72,.94).closePath()
  p.add(red,0,0,0,1,1,1,fairing(tail,.66,.05))
   .add(red,0,0,0,1,1,1,fairing(nose,.56,.045))
   .add(ink,0,0,0,1,1,1,fairing(seat,.57,.043))
   .add(ink,0,.383,-.13,.58,.12,1.08)
   .add(glass,0,1.18,-.85,.47,.49,.14,'round',.4)
   .add(ink,0,1.29,-.69,.88,.08,.09)
   .add(ink,0,.52,.99,.36,.19,.05,'box',-.16)
   .add(silver,0,.52,1.025,.27,.035,.014)
   .add(ink,.36,.39,.686,.215,.71,.215,'tube',axle-.18)
   .add(silver,.36,.45,1.03,.2,.08,.2,'tube',axle)
   .add(ink,.36,.45,1.08,.13,.04,.13,'tube',axle)
   .add(red,0,.64,-.79,.29,.105,.55,'round')
  for(const s of [-1,1]){
    p.add(0x962139,s*.312,.72,.36,.105,.24,1.19,'round',-.22)
      .add(0xffdbac,s*.36,.74,.43,.015,.053,.87,'round',-.22)
      .add(0xfffacb,s*.16,.95,-1.017,.242,.126,.082,'round',0,0,s*.36)
      .add(0xb7081b,s*.143,.83,1.01,.33,.157,.15,'round',0,0,s*.26)
      .add(silver,s*.11,.58,-.754,.052,.62,.052,'tube',.15)
      .add(ink,s*.468,1.52,-.76,.215,.139,.081,'round',0,-s*.38,s*.23)
      .add(silver,s*.46,1.522,-.735,.184,.108,.06,'round',0,-s*.38,s*.23)
    rail(p,ink,.016,[[s*.32,1.32,-.69],[s*.36,1.44,-.75],[s*.47,1.52,-.76]])
    rail(p,silver,.024,[[s*.25,.91,.42],[s*.31,1.04,.78],[s*.22,1.05,.94]])
    rail(p,ink,.053,[[s*.12,.43,.07],[s*.136,.33,.48],[s*.126,.306,.79]])
    if(detail){
      for(let i=0;i<4;i++)p.add(0x481c2b,s*.33,.64+i*.042,.17-i*.055,.024,.021,.18,'round',-.13)
      rail(p,0xffaf57,.011,[[s*.28,.7,-.76],[s*.29,.86,-.89],[s*.26,1.03,-.93]])
    }
  }
  p.mesh(root).name='Fairing'
  for(const z of [-.795,.795]){
    const w=new Parts().add(ink,0,0,0,.61,.18,.61,'tyre',0,0,axle)
      .add(0xca914e,0,0,0,.426,.14,.426,'tyre',0,0,axle)
      .add(silver,0,0,0,.116,.237,.116,'tube',0,0,axle)
    for(let i=0;i<5;i++)w.add(0x906131,0,0,0,.085,.38,.022,'box',i*Math.PI/5)
    if(detail)w.add(silver,.077,0,0,.257,.016,.257,'tyre',0,0,axle)
    const wheel=w.mesh(root)
    wheel.position.set(0,.305,z)
    wheel.name=z<0?'WheelFront':'WheelRear'
  }
  return root
}

export function coach(detail=false){
  const root=new T.Group(), p=new Parts(true)
  p.add(ink,0,.53,0,2.11,.36,6.46)
    .add(0xcd3437,0,1.62,0,2.28,2.34,6.49)
    .add(glass,0,2.08,0,2.31,1.14,6.54)
    .add(0xfff2cc,0,2.77,0,2.35,.36,6.6)
    .add(0x44505a,0,2.94,.64,1.62,.12,2.01)
    .add(0xffb83d,0,1.38,0,2.31,.095,6.53)
    .add(ink,0,.56,3.23,2.1,.18,.13)
    .add(0xffbc36,0,.83,3.26,.55,.19,.06)
  for(const s of [-1,1]){
    for(let j=-3;j<=3;j++)p.add(ink,s*1.155,2.08,j*.885,.034,1.09,.083)
    p.add(0xff3346,s*.9,.99,3.235,.25,.46,.086)
      .add(0xffffd5,s*.85,.78,-3.24,.43,.2,.09)
    for(const z of [-2.05,2.05])p.add(ink,s*1.038,.409,z,.817,.27,.817,'tyre',0,0,axle)
      .add(silver,s*1.061,.409,z,.546,.22,.546,'tube',0,0,axle)
    if(detail){
      for(let i=0;i<5;i++)p.add(ink,s*.58,1.02+i*.052,3.252,.48,.024,.048)
      rail(p,0xffe0ab,.028,[[s*1.149,1.31,-3],[s*1.152,.84,0],[s*1.149,1.31,3]])
    }
  }
  p.mesh(root).name='Kopaja'
  return root
}
