import * as T from 'three'
import { FINISH, roadCenter, TIME_LIMIT } from '../config/constants'
import { shoulderX } from '../config/forks'
import { APPROACH, GATES, getElevation, slopeAt, smooth, spots, widthAt, type Biome, type Spot } from '../config/routes'
import type { GameState } from '../state/gameState'
import type { Models } from '../assets/assetLoader'
import { Parts } from '../entities/parts'
import type { Surfaces } from './surfaces'
import { emitter } from './lights'

const wood = 0x995532, cane = 0xf3b764, foam = 0xfff4db, stone = 0x56495b
const colors: Record<Biome,number[]> = {
  start:[0xffad76,0xffc195,0xe39862],
  gunung:[0x83c4e3,0xe0dacc,0x78954d],
  pantai:[0xff9771,0xffce89,0xe6ac6e],
  pangalengan:[0xa1c9df,0xfce0ba,0x91ae57],
  ciwidey:[0xacc9db,0xdedbdd,0x9e9394],
  ratu:[0xf78865,0xffaf79,0xab795f],
  garut:[0xff8d5c,0xffc075,0xffcb7f],
}
const palette = new Map(Object.entries(colors).map(([k,v])=>[k,v.map(n=>new T.Color(n))]))

function tree(pine:boolean){
  const p=new Parts()
  if(pine){
    p.add(wood,0,2.75,0,.35,5.5,.35,'tube')
    for(let j=0;j<5;j++)p.add(j%2?0x205e42:0x387955,0,2.5+j*.86,0,4-j*.55,2.6,4-j*.55,'cone',0,j*.85)
  }else{
    const trunk=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(-.18,2,0),new T.Vector3(.4,4.75,0)])
    p.add(wood,0,0,0,1,1,1,new T.TubeGeometry(trunk,12,.18,9))
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, lift=i%2?.85:.34
      const arc=new T.CatmullRomCurve3([new T.Vector3(),new T.Vector3(0,lift,1.2),new T.Vector3(0,lift-1.2,2.65)])
      const leaf=new T.TubeGeometry(arc,9,.49,6)
      const xyz=leaf.attributes.position
      for(let j=0;j<xyz.count;j++){
        const t=leaf.attributes.uv.getX(j)
        xyz.setX(j,xyz.getX(j)*Math.sin(t*Math.PI))
        const mid=arc.getPointAt(t).y
        xyz.setY(j,mid+(xyz.getY(j)-mid)*.19)
      }
      leaf.computeVertexNormals()
      p.add(i%2?0x478448:0x70a839,.4,4.75,0,1,.94,1,leaf,0,a)
    }
    p.add(0x835431,.35,4.61,0,.61,.54,.59,'round')
  }
  return p.mesh()
}
function hut(p:Parts,x:number,z:number,stall:boolean) {
  for(const a of [-1,1]) for(const b of [-1,1])
    p.add(cane,x+a*1.65,1.45,z+b*1.45,.17,3,.17,'tube')
  p.add(wood,x,.26,z,4,.32,3.6)
    .mark('warm').add(stall ? 0xcf4536 : 0xcb7b36,x,3.54,z,6.4,1.78,5.9,'cone')
    .add(wood,x,1,z-1.45,3.42,.32,.26)
  if(stall) {
    p.add(wood,x,.9,z+1.42,3.8,1.2,.54)
    for(let i=-2;i<=2;i++)p.add(i%2?0xffb225:0xffef7e,x+i*.74,2.38,z+1.48,.46,.6,.46,'round')
  }
}
function foamLines(p:Parts,x:number,z:number) {
  for(let i=0;i<6;i++) p.add(foam,x+Math.sin(9*i)*2,.025,z+i*1.3,2+i%4,.03,.15,'rock',0,.22)
}
function landscape(key: Biome | 'ocean') {
  const p=new Parts()
  if(key==='start') {
    p.add(0xae4c43,11,1,0,14,11,16,'rock')
      .add(0xe27645,9,4,0,12,9,13,'rock')
      .add(0xffab66,9,7,0,9,3.3,11,'rock')
      .add(0xd46448,22,1,0,18,24,20,'rock')
    for(let i=0;i<3;i++)p.add(0x824453,2+i,.3,i*2,1.7,1.8+i,2,'rock')
  } else if(key==='gunung'||key==='pangalengan') {
    for(let i=0;i<5;i++){
      p.add(0x527e38,4+i*3.2,i*.94-.8,0,5,2.4,17,'rock')
      for(let j=0;j<4;j++)
        p.add((i+j)%2 ? 0x7db43a : 0x92c647,3.6+i*3.2,i*.94+.46,j*3.4-5,3,1.6,4.4,'rock')
    }
    p.add(0x43745f,22,2,1,18,19,20,'rock')
  } else if(key==='ciwidey') {
    p.mark('water').add(0x40d9ca,4,.03,0,8,.15,12,'tube')
    for(let j=0;j<4;j++)p.add(j%2?0x797080:0x605365,11+j*2,2,0,8,10+j*3,12,'rock')
    p.add(0xf9e675,2,.18,4,2,.85,1.4,'rock')
  } else {
    p.mark('water').add(key==='garut'?0x33bcbc:0x439bae,23,-.26,0,40,.5,15)
    foamLines(p,7,-4)
    if(key==='ocean') {
      p.mark('water').add(0x388fa5,3,-.23,0,7.4,.46,15)
      foamLines(p,2,-6)
      p.add(stone,11,.55,3,3,3.4,4,'rock')
    } else if(key==='ratu') {
      p.add(stone,6,1,-3,6.6,8,9,'rock')
      hut(p,3.1,3,true)
    } else {
      p.add(stone,10,.55,2,3,3,4,'rock')
    }
  }
  return p.mesh()
}

function diorama(id: Spot) {
  const p=new Parts()
  const lake=id==='pangalengan', crater=id==='ciwidey'
  const water=crater ? 0x39e5cc : lake ? 0x439899 : 0x258fa4
  p.mark('water').add(water,0,-.69,-52,210,1,124)
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9, x=34*Math.sin(a), z=34*Math.cos(a)
    // +Z menunjuk ke jalan masuk. Sisakan koridor untuk jalan dan kamera,
    // termasuk radius batu/tebing, bukan hanya pusat objek.
    if(z>0 && Math.abs(x)<24)continue
    if (lake||crater||i<4||i>14) {
      p.add(crater ? 0x756878 : lake ? 0x558559 : 0x725466,x,0,z,
        19,13+7*Math.sin(i*4),18,'rock')
    }
    p.add(foam,x*.53,-.17,z*.55,3+i%4,.03,.2,'rock')
  }
  // Area parkir tersambung ke ujung jalan, sepuluh meter di depan garis.
  p.add(crater?0x877e83:wood,0,-.25,3,14,.4,15)
  for(let i=0;i<30;i++)p.add(i%2 ? 0xc88652 : 0xecab68,0,-.04,10-i*.5,14,.08,.48)
  for(const side of [-1,1]) {
    for(let j=0;j<6;j++) p.add(wood,side*6.7,.45,8-j*2.4,.24,1.1,.24,'tube')
    p.add(cane,side*6.7,.85,2, .13,.16,12.45)
  }
  if(lake || id==='ratu') {
    for(let i=0;i<23;i++)p.add(i%2?wood:cane,0,-.05,-5-i*.53,3.5,.16,.5)
    if(lake) {
      p.add(0xb93226,-3.7,.03,-7,2.3,1.12,5.8,'round',0,.45)
        .add(creamDeck,-3.7,.46,-7,1.84,.35,4.74,'round',0,.45)
        .add(wood,-3.7,2.3,-7,.105,4.6,.105,'tube')
        .add(creamDeck,-3.08,2.68,-7,2.15,3.6,.23,'cone')
    } else {
      p.add(wood,6,-.06,-7,6,.15,9)
      hut(p,5.9,-8.6,true)
      p.add(stone,-10,1,-9,10,12,9,'rock')
      foamLines(p,-6,-10)
    }
  } else if(crater) {
    p.add(stone,0,.05,-7,8,.4,6,'tube')
    for(let i=0;i<10;i++) {
      const a=i*.33
      p.add(0xf5d345,8*Math.cos(a),.3,-5-6*Math.sin(a),2,1.5,2,'rock')
    }
  } else {
    p.add(wood,-6,-.06,-7,6,.15,9)
    hut(p,-5.9,-8.6,false)

    p.add(stone,3,1,-10,4,9,5,'rock',0,0,.26)
      .add(0x875745,5,1,-10,3,5.5,3,'rock')
      .add(0xffd57c,0,-.46,-4,21,.65,16,'tube')
    foamLines(p,-5,-10)
  }
  return p.mesh()
}
const creamDeck=0xffe6ac

export function createScenery(scene:T.Scene,surfaces:Surfaces,sky:T.Color,assets:Models={}) {
  const stock=new T.Group()
  stock.visible=false
  scene.add(stock)
  const models=new Map([...Object.keys(colors),'ocean'].map(id=>{
    const obj=landscape(id as Biome | 'ocean')
    surfaces.finish(obj,'land')
    stock.add(obj)
    return [id,obj]
  }))
  const posts = new Parts().add(stone,0,.52,0,.18,1.16,.18)
    .add(0xffcd44,0,.98,0,.22,.34,.23).mesh()
  const palm=assets.palm??tree(false), pine=assets.pine??tree(true)
  function plant(parent:T.Object3D,source:T.Object3D,x:number,y:number,z:number){
    const obj=source.clone()
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  const pool=Array.from({length:28},(_,i)=>{
    const a=posts.clone(), b=posts.clone(), pole=posts.clone()
    scene.add(a,b,pole)
    const bulb=i%2?emitter(scene,0,0,0,.55,.52,0xffb731):null
    const trees=[a,b].map(parent=>({
      palm:plant(parent,palm,1.85,0,1),pine:plant(parent,pine,5,1,2),
    }))
    return {a,b,pole,bulb,trees}
  })
  const destinations=Object.keys(spots).map(key=>{
    const obj=diorama(key as Spot)
    surfaces.finish(obj,'deck')
    if(key==='garut')plant(obj,palm,5,0,-7)
    if(key==='ratu')for(let j=-2;j<=2;j++)
      emitter(obj,5.9+j*.74,2.38,-6.86,.35,.48,0xffb731)
    scene.add(obj)
    return {id:key,obj}
  })
  const steam=Array.from({length:7},()=>{
    const puff=new T.Mesh(new T.DodecahedronGeometry(.65),new T.MeshBasicMaterial({
      color:0xfafff2,transparent:true,depthWrite:false,
    }))
    scene.add(puff)
    return puff
  })
  const fog=(scene.fog as T.FogExp2).color
  const sunset=new T.Color(0xff743e), haze=new T.Color(0xffac63)
  const wave=new Parts().add(foam,0,0,0,3,.04,.26,'rock').mesh()
  const waves=Array.from({length:12},()=>{
    const obj=wave.clone()
    scene.add(obj)
    return obj
  })
  const shoulder=new T.Color()
  return function update(s:GameState) {
    const from=s.spot ? s.region! : 'start'
    const to=s.spot ?? s.region ?? 'start'
    const t=smooth((s.distance-GATES[s.spot?1:0])/APPROACH)
    const first=palette.get(from)!, second=palette.get(to)!
    sky.copy(first[0]).lerp(second[0],t)
    fog.copy(first[1]).lerp(second[1],t)
    const dusk=smooth((s.distance-GATES[1])/(FINISH-GATES[1]))
    sky.lerp(sunset,.86*dusk)
    fog.lerp(haze,.78*dusk)
    shoulder.copy(first[2]).lerp(second[2],t)
    const base=Math.floor(s.distance/13)-1
    pool.forEach(({a,b,pole,bulb,trees},i)=>{
      const index=base+Math.floor(i/2), z=index*13, side=i%2===0?-1:1
      const edge=shoulderX(z,side,s.choices)??side*widthAt(z)/2
      const x=roadCenter(z)+edge+side*.86, y=getElevation(z,s)
      const active=z<FINISH-48
      pole.visible=active
      pole.position.set(x,y,-z)
      const mix=smooth((t-.38*(.5+.5*Math.sin(index*613+side)))/.62)
      const pitch=Math.atan(slopeAt(z,s))
      function set(obj:T.Mesh, key:Biome, scale:number) {
        obj.visible=active && scale>.001
        if(!obj.visible)return
        const plants=trees[obj===a?0:1]
        plants.palm.visible=key==='pantai'||key==='garut'
        plants.pine.visible=key==='pangalengan'||key==='gunung'
        const model=models.get(key==='ratu' && side===-1?'ocean':key)!
        obj.geometry=model.geometry
        obj.material=model.material
        obj.position.set(x+side*.7,y,-z)
        obj.rotation.set(pitch,side<0?Math.PI:0,0)
        const height=key==='start' && z<25 ? .46 : 1+.27*Math.sin(index*7+side)
        obj.scale.set(scale,scale*height,1)
      }
      set(a,from,1-mix)
      set(b,to,mix)
      if(bulb){
        bulb.visible=active && to==='ratu' && mix>.9
        if(bulb.visible){
          b.updateMatrix()
          bulb.position.set(3.1,2.38,4.82).applyMatrix4(b.matrix)
        }
      }
    })
    const endY=getElevation(FINISH,s), endX=roadCenter(FINISH)
    destinations.forEach(({id,obj})=>{
      obj.visible=s.spot===id && s.distance>FINISH-150
      if(obj.visible)obj.position.set(endX,endY,-FINISH-10)
    })
    const clock=TIME_LIMIT-s.time+s.victoryTime
    waves.forEach((obj,i)=>{
      obj.visible=s.region==='pantai' && s.distance>FINISH-125
      if(!obj.visible)return
      const phase=clock*1.5+i*2.1
      obj.position.set(endX+Math.sin(i*5)*13,endY-.16,-FINISH-18-i*1.58+Math.cos(phase))
      obj.scale.x=1+.55*Math.sin(phase)
    })
    steam.forEach((p,i)=>{
      p.visible=s.spot==='ciwidey' && s.distance>FINISH-100
      if(!p.visible)return
      const age=(clock*.32+i/7)%1
      p.position.set(endX+(i%2?-4:4)+age,endY+age*4,-FINISH-18-i*.7)
      p.material.opacity=.36*Math.sin(Math.PI*age)
      p.scale.setScalar(.75+age*1.5)
    })
    return shoulder
  }
}
