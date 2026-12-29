import * as T from 'three'
import { TIME_LIMIT, VEHICLES } from '../config/constants'
import type { GameState } from '../state/gameState'
import { Parts } from './parts'
import { coach } from './bodywork'
import type { Models } from '../assets/assetLoader'
import { rider } from './vehicles'
import { emitter } from '../renderer/lights'
import type { Surfaces } from '../renderer/surfaces'

const black=0x1c2030, glass=0x264264, cream=0xfff1ce, axle=Math.PI/2
function wheel(p:Parts,x:number,z:number,r=.36) {
  p.add(black,x,r,z,r*2,.24,r*2,'tyre',0,0,axle)
    .add(0xc9d5d8,x,r,z,r,.27,r,'tube',0,0,axle)
}

function placard(parent:T.Object3D,y:number,z:number,w:number,h:number) {
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=208
  const ctx=canvas.getContext('2d')!
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  board.position.set(0,y,z)
  parent.add(board)
  let last=''
  return (text:string)=>{
    if(text===last)return
    last=text
    const lines=text==='BAKSO' ? [text] : text==='JANGAN DEKET2 BELUM MANDI' ?
      ['JANGAN DEKET2','BELUM MANDI'] : text.split(/ (?=[^ ]+$)/)
    ctx.fillStyle='#241a30'
    ctx.fillRect(0,0,512,208)
    ctx.strokeStyle='#ffc62b'
    ctx.lineWidth=9
    ctx.strokeRect(5,5,502,198)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font=lines.length===1?'900 144px Arial':'italic 900 82px Arial'
    lines.forEach((line,i)=>{
      ctx.fillStyle=i?'#ffcd36':'white'
      ctx.fillText(line,256,lines.length===1?110:63+i*90,464)
    })
    map.needsUpdate=true
  }
}

export function trafficVehicle(i:number,surfaces:Surfaces,models:Models) {
  const {kind,width:w,length:d,height:h,color:c}=VEHICLES[i]
  const p=new Parts(true)
  const loaded=kind==='bus'?models.bus??coach():kind==='truck'||kind==='angkot'?models[kind]:undefined
  const root=new T.Group()
  let animate: (s:GameState,t:number)=>void=()=>{}
  if(kind==='matic'){
    wheel(p,0,-.7,.27)
    wheel(p,0,.68,.27)
    p.add(c,0,.6,.4,.77,.72,1.24,'round')
      .add(black,0,.91,.3,.57,.18,.99,'round')
      .add(c,0,.78,-.58,.7,1,.36,'round',.16)
      .add(c,0,1.27,-.6,.94,.16,.17)
      .add(cream,0,1.31,-.72,.27,.27,.21,'round')
      .add(0xff3732,0,.69,1,.24,.12,.11)
    const body=rider(false,true)
    body.position.y=.95
    body.scale.setScalar(.91)
    root.add(body)
    const signal=emitter(root,-.33,.75,.96,.27,.155,0xff9900)
    animate=(s,t)=>{
      const r=s.rivals[i]
      const lit=r.maneuver && r.x<3.35 && Math.floor(t*4)%2===0
      signal.material.color.setHex(lit?0xffff25:0xb3530c).multiplyScalar(lit?6:1)
      signal.scale.setScalar(lit?1.5:1)
    }
  }else if(kind==='bakso'){
    wheel(p,0,-1,.29)
    for(const side of [-1,1])wheel(p,side*.56,.72,.32)
    p.add(black,0,.53,0,1,.22,2.45)
      .add(c,0,.92,.57,1.38,.78,1.44)
      .add(0x8ec5c2,0,1.68,.57,1.25,.78,1.34)
      .add(c,0,2.13,.57,1.49,.18,1.58)
      .add(c,0,1.27,.56,1.42,.08,1.51)
      .add(0x9fadb6,.28,1.55,1.17,.53,.47,.53,'tube')
      .add(cream,.28,1.8,1.17,.56,.06,.56,'tube')
      .add(black,.28,1.86,1.17,.12,.09,.12,'tube')
    for(const side of [-1,1])p.add(c,side*.62,1.68,1.23,.09,.83,.14)
    for(let j=0;j<5;j++)p.add(cream,-.29,1.38+j*.1,1.28,.42,.08,.36,'tube')
    const driver=rider(false)
    driver.position.set(0,.83,-.56)
    root.add(driver)
    placard(root,.94,1.31,1.25,.53)('BAKSO')
  }else{
    const van=kind==='bus'||kind==='angkot'
    const cab=van?d:1.65, height=van?h:2.08, center=(cab-d)/2
    if(loaded)root.add(loaded)
    else {
      p.add(black,0,.45,0,w*.92,.28,d)
        .add(c,0,(height+.5)/2,center,w,height-.5,cab)
        .add(cream,0,height,center,w+.03,.13,cab+.05)
        .add(glass,0,height-.52,center,w+.025,.74,cab+.025)
        .add(cream,0,.94,center,w+.04,.12,cab+.04)
      for(const side of [-1,1]){
        for(let j=0;j<=Math.round(cab);j++)
          p.add(c,side*w/2,height-.5,center+cab*(j/Math.round(cab)-.5),.06,.84,.11)
        for(const z of [-d*.32,d*.32])wheel(p,side*(w/2-.08),z)
        p.add(0xff2425,side*w*.38,.71,d/2+.02,.29,.22,.08)
          .add(cream,side*w*.37,.76,-d/2-.03,.32,.21,.08)
      }
      p.add(0xffcb35,0,.69,d/2+.04,.47,.17,.04)
    }
    if(kind==='bus'){
      const colors=[0x36e7ff,0xff4860,0xffce32,0x7cffbb]
      const lights=Array.from({length:6},(_,j)=>emitter(root,(j-2.5)*.343,h-.55,d/2+.06,.3,.155,colors[j%4]))
      animate=(_,t)=>lights.forEach((l,j)=>l.material.color.setHex(colors[(j+Math.floor(t*3))%4]).multiplyScalar(6))
    }
    if(!van){
      const bed=d-cab
      if(!loaded){
        p.add(black,0,.66,cab/2,w,.22,bed)
        for(const side of [-1,1])p.add(c,side*(w/2-.06),.95,cab/2,.13,.61,bed)
        p.add(c,0,.95,d/2-.04,w,.61,.1)
      }
      if(kind==='truck'){
        if(!loaded){
          for(let j=0;j<5;j++)p.add(j%2?0xa25a2f:0xc6813e,0,1+j*.248,cab/2,w+.08,.23,bed)
          p.mark('warm').add(0x166b6e,0,2.34,cab/2,w+.16,.73,bed+.12)
            .mark('warm').add(0x2e9896,0,2.69,cab/2,w,.68,bed,'tube')
          for(let j=0;j<4;j++)p.add(black,0,1.91,cab/2+bed*(j-1.5)/4,w+.2,1.77,.048)
        }
        const update=placard(root,1.61,d/2+.11,w,.94)
        animate=(s,t)=>{
          update(s.quote)
          root.rotation.z=.085*Math.sin(2.45*t)
        }
      }else{
        for(let row=0;row<4;row++)for(let col=-1;col<=1;col++){
          const x=col*.56,z=.02+row*.58
          p.add(0x1887db,x,1.43,z,.52,1.04,.52,'tube')
            .add(0x59d0ff,x,1.94,z,.52,.32,.52,'cone')
            .add(0x103f88,x,2.12,z,.19,.14,.19,'tube')
          for(const y of [1.23,1.72])p.add(0x86daff,x,y,z,.55,.055,.55,'tube')
        }
      }
    }
  }
  if(!loaded)p.mesh(root)
  root.traverse(o=>{
    if(o instanceof T.Mesh && o.geometry.hasAttribute('surface')&&!o.userData.imported)
      surfaces.finish(o,kind==='truck'?'tarp':'body')
  })
  return {root,update:(s:GameState)=>animate(s,TIME_LIMIT-s.time)}
}
