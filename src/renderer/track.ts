import * as T from 'three'
import { FINISH, roadCenter } from '../config/constants'
import { APPROACH, GATES, getElevation, LIP, options, RAMPS, RAMP_LENGTH, routeName, widthAt, type Route } from '../config/routes'
import { Parts } from '../entities/parts'

const white = 0xfff3dc, yellow = 0xffce45, dark = 0x232338

function sign(parent: T.Group, text: string, left: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 220
  const c = canvas.getContext('2d')!
  c.fillStyle='#00603e'
  c.fillRect(0,0,768,220)
  c.strokeStyle=c.fillStyle='#fffdf3'
  c.lineWidth=8
  c.strokeRect(10,10,748,200)
  c.font='900 84px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText((left ? '←  ' : '') + text.toUpperCase() + (left ? '' : '  →'),384,112,690)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(new T.PlaneGeometry(7.85,2.25),new T.MeshBasicMaterial({map, fog:false}))
  board.position.set(left ? -4 : 4,6.35,.12)
  parent.add(board)
}

export function createTrack(scene: T.Scene) {
  // Setiap baris menggunakan dua penampang yang sama dengan baris tetangganya.
  // Ganti hanya atribut posisi saat rute berubah, tanpa alokasi mesh GPU baru.
  const road = new T.BufferGeometry()
  const pos: number[] = [], colors: number[] = [], samples: number[] = [], indices: number[] = []
  const rows: number[] = []
  function strip(z: number, end: number, left: number, right: number, y: number,
    tint: number, edge = 0, top = y, full = false) {
    const col = new T.Color(tint), base = samples.length
    for (const s of [z,end]) {
      for (const x of [left,right]) {
        pos.push(roadCenter(s)+x+(full ? Math.sign(x) : edge)*widthAt(s)/2, s===z ? y : top,-s)
        samples.push(s)
        colors.push(col.r,col.g,col.b)
      }
    }
    indices.push(base,base+1,base+2,base+1,base+3,base+2)
  }
  const start = -30
  for (let z=start;z<FINISH;z++) {
    rows.push(indices.length)
    const gate = GATES.find(g=>z>=g-APPROACH && z<g)
    const ramp = RAMPS.find(lip=>z>=lip-RAMP_LENGTH && z<lip)
    const surface = (s:number) => ramp ? LIP*(1+(s-ramp)/RAMP_LENGTH) : 0
    const a = surface(z), b = surface(z+1)
    const tint = ramp ? (z%3===0 ? yellow : 0xed682c) : 0x52556a
    strip(z,z+1,-.29,.29,a,tint,0,b,true)
    for (const side of [-1,1]) {
      strip(z,z+1,-.29,.29,.026,Math.floor(z/3)%2 ? white : 0xe74337,side)
      strip(z,z+1,-side*.6-.07,-side*.6+.07,a+.016,yellow,side,b+.016)
      if (!gate && !ramp && z%9<4) strip(z,z+1,side*2-.07,side*2+.07,.017,white)
      if (gate) strip(z,z+1,side*.18-.065,side*.18+.065,.02,white)
    }
    if (z>=FINISH-2) for(let i=-6;i<6;i++) strip(z,z+1,i,i+1,.035,(z+i)%2?dark:white)
  }
  const positions = new T.Float32BufferAttribute(pos,3)
  road.setIndex(indices)
  road.setAttribute('position',positions)
  road.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const asphalt = new T.Mesh(road,new T.MeshBasicMaterial({vertexColors:true}))
  asphalt.frustumCulled=false
  scene.add(asphalt)
  const ground = new T.PlaneGeometry(220,FINISH-start,1,FINISH-start)
  ground.rotateX(-Math.PI/2)
  ground.translate(0,0,-(FINISH+start)/2)
  const shoulder = new T.Mesh(ground,new T.MeshBasicMaterial())
  shoulder.frustumCulled=false
  scene.add(shoulder)
  const gates = GATES.map(z=>{
    const root = new T.Group()
    const p = new Parts()
    for(const x of [-8,8]) p.add(dark,x,3.3,0,.25,6.7,.26)
    p.add(dark,0,6.4,0,16,.28,.2).mesh(root)
    root.position.set(roadCenter(z),0,-z)
    scene.add(root)
    return root
  })
  const signs = (['start','gunung','pantai'] as const).map(key=>{
    const group = new T.Group()
    options[key].forEach((id,i)=>sign(group,routeName(id),i===0))
    gates[key==='start'?0:1].add(group)
    return group
  })
  let previous = ''
  return function update(route: Route, z: number, tint: T.Color) {
    const key = route.spot ?? route.region ?? 'start'
    if (previous!==key) {
      previous=key
      const heights = Array.from({length:FINISH-start+1},(_,i)=>getElevation(i+start,route))
      samples.forEach((s,i)=>positions.setY(i,pos[i*3+1]+heights[s-start]))
      positions.needsUpdate=true
      const g = ground.attributes.position
      for(let i=0;i<g.count;i++) g.setY(i,heights[-Math.round(g.getZ(i))-start]-.09)
      g.needsUpdate=true
      gates.forEach((obj,i)=>obj.position.y=getElevation(GATES[i],route))
      signs[1].visible=route.region!=='pantai'
      signs[2].visible=route.region==='pantai'
    }
    const first=Math.max(0,Math.floor(z)-start-22)
    const last=Math.min(rows.length,first+180)
    road.setDrawRange(rows[first],(rows[last]??indices.length)-rows[first])
    ground.setDrawRange((rows.length-last)*6,(last-first)*6)
    shoulder.material.color.copy(tint)
  }
}
