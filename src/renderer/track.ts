import * as T from 'three'
import { FINISH, roadCenter } from '../config/constants'
import { APPROACH, GATES, getElevation, LIP, options, RAMPS, RAMP_LENGTH, RAMP_WIDTH, routeName, widthAt } from '../config/routes'
import { SIDES, SPLIT, forkIndex, ribbon } from '../config/forks'
import type { GameState } from '../state/gameState'
import { Parts } from '../entities/parts'
import type { Surfaces } from './surfaces'
import type { Asphalt } from '../assets/assetLoader'

const white = 0xfff3dc, yellow = 0xffce45, dark = 0x232338

function sign(parent: T.Group, text: string, left: boolean, x:number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 147
  const c = canvas.getContext('2d')!
  c.scale(2/3,2/3)
  c.fillStyle='#00603e'
  c.fillRect(0,0,768,220)
  c.strokeStyle=c.fillStyle='#fffdf3'
  c.lineWidth=8
  c.strokeRect(10,10,748,200)
  c.font='900 84px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText((left ? '\u2190  ' : '') + text.toUpperCase() + (left ? '' : '  \u2192'),384,112,690)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(new T.PlaneGeometry(8,2.25),new T.MeshBasicMaterial({map,fog:false}))
  board.position.set(x,5.9,.18)
  parent.add(board)
}

function gantry(scene:T.Scene,z:number, keys:('start'|'gunung'|'pantai')[],offset:number) {
  const root=new T.Group(), frame=new Parts()
  for(const side of SIDES) {
    const x=side*offset
    frame.add(dark,x,5.92,0,8.4,.26,.24)
    frame.add(dark,x+side*4.3,3,0,.23,6,.25)
    frame.add(dark,x-side*5,3,0,.22,6,.25).add(dark,x-side*4.6,5.92,0,1.1,.26,.24)
  }
  frame.mesh(root)
  const panels=keys.map(key=>{
    const group=new T.Group()
    options[key].forEach((id,i)=>sign(group,routeName(id),i===0,SIDES[i]*offset))
    root.add(group)
    return group
  })
  root.position.set(roadCenter(z),0,-z)
  scene.add(root)
  return (s:GameState)=>{
    root.position.y=getElevation(z,s)
    panels.forEach((panel,i)=>panel.visible=keys.length===1 || keys[i]===(s.region??'gunung'))
  }
}

function divider(scene:T.Scene,gate:number){
  const board=new Parts()
  board.add(dark,0,1.05,0,1.45,1.86,.2)
  for(const side of SIDES)for(let j=0;j<3;j++)
    board.add(yellow,side*.33,.52+j*.54,.12,.82,.23,.05,'box',0,0,-side*.53)
  const mesh=board.mesh(scene)
  const z=gate-SPLIT+5
  mesh.position.set(roadCenter(z),0,-z)
  return (s:GameState)=>mesh.position.y=getElevation(z,s)
}

// Data atribut tetap dialokasikan satu kali. Setiap baris satu meter berbagi
// profil yang sama dengan fisika, termasuk ruas alternatif sesudah gerbang.
export function createTrack(scene:T.Scene, surfaces:Surfaces,pbr?:Asphalt) {
  const road=new T.BufferGeometry()
  const colors:number[]=[], indices:number[]=[], rows:number[]=[]
  type Point={z:number,offset:number,h:number,side:number,edge:number}
  const samples:Point[]=[]
  const start=-30
  function strip(z:number, side:number, edge:number, left:number, right:number, h:number, tint:number) {
    const base=samples.length, color=new T.Color(tint)
    for(const dist of [z,z+1]) for(const offset of [left,right]){
      samples.push({z:dist,offset,h,side,edge})
      colors.push(color.r,color.g,color.b)
    }
    indices.push(base,base+1,base+2,base+1,base+3,base+2)
  }
  for(let z=start;z<FINISH;z++){
    rows.push(indices.length)
    const fork=forkIndex(z)
    const approach=GATES.some(g=>z>=g-APPROACH && z<g-SPLIT)
    if(fork>=0 && z<GATES[fork])strip(z,0,2,0,0,.04,0x86a847)
    for(const side of fork<0 ? [0] : SIDES) {
      strip(z,side,0,0,0,0,pbr?0xdedfeb:0x52556a)
      for(const edge of SIDES) {
        const inner=side && side!==edge && z<GATES[fork]
        strip(z,side,edge,-.18,.18,.063,Math.floor(z/3)%2 ? white : inner ? dark : 0xe74337)
        strip(z,side,edge,-edge*.46-.07,-edge*.46+.07,.017,yellow)
        if(approach)strip(z,side,3,edge*.18-.065,edge*.18+.065,.023,white)
        else if(!side && z%9<4)strip(z,side,3,edge*2-.07,edge*2+.07,.017,white)
      }
      if(side && z%8<4)strip(z,side,3,-.08,.08,.016,white)
    }
    if(z>=FINISH-2)for(let i=-6;i<6;i++)strip(z,0,3,i,i+1,.035,(z+i)%2?dark:white)
  }
  const positions=new T.BufferAttribute(new Float32Array(samples.length*3),3)
  road.setIndex(indices)
  road.setAttribute('position',positions)
  road.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const uv=new Float32Array(samples.length*2)
  const normals=new Float32Array(samples.length*3)
  samples.forEach((p,i)=>{
    uv[i*2]=p.edge===0?(i%2)*(pbr?2:1):-1+(i%2)*.02
    uv[i*2+1]=p.z/8
    normals[i*3+1]=1
  })
  road.setAttribute('uv',new T.BufferAttribute(uv,2))
  road.setAttribute('normal',new T.BufferAttribute(normals,3))
  const grain=pbr?.color??surfaces.texture('asphalt')
  const material=new T.MeshStandardMaterial({
    vertexColors:true,map:grain,roughness:.93,roughnessMap:pbr?.roughness??grain,
    bumpMap:pbr?null:grain,bumpScale:.024,normalMap:pbr?.normal??null,normalScale:new T.Vector2(.58,.58),
  })
  // U negatif khusus cat dan median. Pertahankan kontras dalam satu draw call.
  if(pbr)material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'if(vMapUv.x>=0.) diffuseColor *= texture2D(map,vMapUv);')
  }
  const asphalt=new T.Mesh(road,material)
  asphalt.frustumCulled=false
  scene.add(asphalt)
  const ground=new T.PlaneGeometry(220,FINISH-start,1,FINISH-start)
  ground.rotateX(-Math.PI/2)
  ground.translate(0,0,-(FINISH+start)/2)
  const shoulder=new T.Mesh(ground,new T.MeshLambertMaterial({map:surfaces.texture('earth')}))
  const groundUV=ground.attributes.uv
  for(let i=0;i<groundUV.count;i++)groundUV.setXY(i,groundUV.getX(i)*32,groundUV.getY(i)*268)
  shoulder.frustumCulled=false
  scene.add(shoulder)

  const furniture=GATES.flatMap((gate,i)=>{
    const keys:('start'|'gunung'|'pantai')[]=i===0?['start']:['gunung','pantai']
    const entry=gate-SPLIT+22
    return [gantry(scene,entry,keys,ribbon(entry,gate,1,0).center),gantry(scene,gate,keys,16.5),divider(scene,gate)]
  })
  const ramps=RAMPS.map(lip=>makeRamp(scene,lip))
  let previous=''
  return function update(s:GameState,z:number,tint:T.Color) {
    const key=[s.region,s.spot,...s.choices,...s.rampX].join('/')
    if(key!==previous) {
      previous=key
      const heights=Array.from({length:FINISH-start+1},(_,i)=>getElevation(i+start,s))
      for(let j=0;j<rows.length;j++){
        const dist=j+start, fork=forkIndex(dist)
        const begin=indices[rows[j]], end=indices[rows[j+1]]??samples.length
        for(let i=begin;i<end;i++){
          const p=samples[i]
          const path=fork>=0 ? ribbon(p.z,GATES[fork],p.side || 1,s.choices[fork]) : null
          const center=path?.center??0, half=path?.half??widthAt(p.z)/2
          const edge=i%2===0?-1:1
          let x=center+p.offset
          if(p.edge===2)x=edge*(center-half)
          else if(p.edge!==3)x+=(p.edge||edge)*half
          positions.setXYZ(i,roadCenter(p.z)+x,heights[p.z-start]+p.h,-p.z)
        }
      }
      positions.needsUpdate=true
      const g=ground.attributes.position
      for(let i=0;i<g.count;i++)g.setY(i,heights[-Math.round(g.getZ(i))-start]-.09)
      g.needsUpdate=true
      furniture.forEach(update=>update(s))
      ramps.forEach((update,i)=>update(s,s.rampX[i]))
    }
    const first=Math.max(0,Math.floor(z)-start-22)
    const last=Math.min(rows.length,first+180)
    road.setDrawRange(rows[first],(rows[last]??indices.length)-rows[first])
    ground.setDrawRange((rows.length-last)*6,(last-first)*6)
    shoulder.material.color.copy(tint)
    shoulder.material.map=surfaces.texture(s.spot==='ciwidey'?'ash':s.region==='pantai'?'sand':s.region?'grass':'earth')
  }
}

function makeRamp(scene:T.Scene,lip:number) {
  const p=new Parts(), width=RAMP_WIDTH, h=LIP/2
  p.add(0xc64121,0,-.14,0,width,.28,RAMP_LENGTH)
  for(const side of SIDES){
    p.add(dark,side*(width/2-.11),.02,0,.22,.055,RAMP_LENGTH)
    for(let j=0;j<4;j++)p.add(0xffed20,side*.71,.045,3-j*2,1.78,.06,.49,'box',0,-side*.5)
  }
  const deck=p.mesh(scene)
  const z=lip-RAMP_LENGTH/2
  // Geser penampang mengikuti tikungan dan elevasi tanpa memutar tepi ramp.
  deck.matrixAutoUpdate=false
  return (s:GameState,x:number)=>{
    const end=lip-RAMP_LENGTH
    const dy=(getElevation(lip,s)-getElevation(end,s)+LIP)/RAMP_LENGTH
    const dx=(roadCenter(lip)-roadCenter(end))/RAMP_LENGTH
    deck.matrix.set(1,0,-dx,roadCenter(z)+x, 0,1,-dy,getElevation(z,s)+h+.015, 0,0,1,-z, 0,0,0,1)
    deck.matrixWorldNeedsUpdate=true
  }
}
