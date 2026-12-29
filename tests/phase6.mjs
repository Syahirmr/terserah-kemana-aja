// Node 22.18+. Uji tanpa jaringan atau server. Kanvas dan dekode bitmap digantikan stub.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {files, modelIds} from '../src/config/assets.ts'

const manifest=Object.values(files)
globalThis.testEnv={GAME_ASSETS:manifest,BASE_URL:'/'}
registerHooks({
  resolve(id,context,next){
    if(id.startsWith('.')&&context.parentURL?.endsWith('.ts')&&!id.endsWith('.js')&&!id.endsWith('.ts'))id+='.ts'
    return next(id,context)
  },
  load(url,context,next){
    if(url.endsWith('/src/assets/assetLoader.ts'))return {format:'module-typescript',shortCircuit:true,
      source:'import.meta.env=globalThis.testEnv;\n'+readFileSync(new URL(url),'utf8')}
    return next(url,context)
  }
})
const {loadAssets,createLighting}=await import('../src/assets/assetLoader.ts')
const {createEntities}=await import('../src/entities/entities.ts')
const {createScenery}=await import('../src/renderer/scenery.ts')
const {createTrack}=await import('../src/renderer/track.ts')
const {disposeScene}=await import('../src/renderer/sceneRenderer.ts')
const {Surfaces}=await import('../src/renderer/surfaces.ts')
const {game:s, resetGame}=await import('../src/state/gameState.ts')
const {step}=await import('../src/physics/arcadePhysics.ts')
const {BIKE,VEHICLES}=await import('../src/config/constants.ts')
let total=0
for(const file of manifest){
  const bytes=readFileSync('public/'+file)
  total+=bytes.length
  if(file.endsWith('.glb')){
    assert.ok(bytes.length<2e6)
    const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
    for(const part of [...json.buffers,...json.images??[]])assert.ok(!part.uri)
  }
}
assert.ok(total<12e6)
const nativeFetch=globalThis.fetch
let broken=''
globalThis.fetch=async url=>{
  if(String(url).startsWith('blob:'))return nativeFetch(url)
  assert.ok(manifest.includes(url.slice(1)))
  if(url===broken)return new Response('bad')
  return new Response(readFileSync('public'+url))
}
globalThis.self=globalThis
globalThis.ProgressEvent??=class{}
let live=0
globalThis.ImageBitmap=class {
  constructor(){live++}
  close(){assert.ok(!this.closed);this.closed=true;live--}
}
globalThis.createImageBitmap=async()=>new ImageBitmap()
const noop=()=>{}
const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop:noop}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
},{get:(target,name)=>target[name]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
// Periksa pemilihan dan umur target PMREM tanpa membuat konteks WebGL.
let targets=0, generators=0
function target(kind){
  targets++
  const rt=new T.WebGLRenderTarget()
  rt.texture.name=kind
  rt.addEventListener('dispose',()=>targets--)
  return rt
}
const pmrem=T.PMREMGenerator.prototype
pmrem.fromScene=()=>target('room')
pmrem.fromEquirectangular=()=>target('sunset')
pmrem.dispose=()=>generators++
const renderer={getContext:()=>({isContextLost:()=>false,getExtension:()=>true,getParameter:()=>2048})}
for(const mode of ['full','partial','fallback']){
  testEnv.GAME_ASSETS=mode==='full'?manifest:mode==='partial'?[files.bus,files.truck,files.color]:[]
  broken=mode==='partial'?'/models/truck.glb':''
  const assets=await loadAssets()
  const {models,asphalt,sunset}=assets
  assert.deepEqual(Object.keys(models).sort(),mode==='full'?[...modelIds].sort():mode==='partial'?['bus']:[])
  assert.equal(!!asphalt,mode==='full')
  assert.equal(!!sunset,mode==='full')
  if(sunset)assert.equal(sunset.image.width,1024)
  for(const [id,model] of Object.entries(models)){
    const box=new T.Box3().setFromObject(model,true)
    const size=box.getSize(new T.Vector3())
    const center=box.getCenter(new T.Vector3())
    assert.ok(Math.abs(box.min.y)+Math.abs(center.x)+Math.abs(center.z)<1e-4,id)
    const expected=id==='vario'?BIKE:VEHICLES.find(v=>v.kind===id)
    if(expected)assert.ok(Math.abs(size.x-expected.width)+Math.abs(size.z-expected.length)<1e-4,id)
  }
  const scene=new T.Scene(), surfaces=new Surfaces()
  generators=0
  const lighting=createLighting(renderer,scene,sunset)
  for(const high of [false,true,true,false,true]){
    lighting.update(high)
    assert.equal(scene.environment.name,high&&sunset?'sunset':'room')
    assert.equal(targets,1)
  }
  assert.equal(generators,sunset?4:1)
  lighting.dispose()
  assert.equal(targets,0)
  scene.fog=new T.FogExp2()
  const track=createTrack(scene,surfaces,asphalt)
  const scenery=createScenery(scene,surfaces,new T.Color(),models)
  const entities=createEntities(scene,surfaces,models)
  let coated=0
  scene.traverse(o=>{
    if(o.material?.clearcoat===.85){
      assert.ok('PHYSICAL' in o.material.defines)
      assert.equal(o.material.clearcoatRoughness,.15)
      coated++
    }
  })
  assert.ok(coated>=6)
  for(const [a,b,id] of [[-1,-1,'pangalengan'],[-1,1,'ciwidey'],[1,-1,'ratu'],[1,1,'garut']]){
    resetGame(()=>.42)
    for(let i=0;i<9000 && s.phase==='PLAYING';i++){
      step(s,s.distance<920?a:b,1/120)
      if(i%120===0 || s.won){
        track(s,s.distance,scenery(s))
        entities.update(s)
        assert.ok(entities.bike.position.toArray().every(Number.isFinite))
      }
    }
    assert.ok(s.won && s.spot===id)
  }
  const resources=new Set(surfaces.textures())
  scene.traverse(o=>{
    if(!o.isMesh)return
    resources.add(o.geometry)
    for(const m of [o.material].flat()){
      resources.add(m)
      for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
    }
  })
  for(const item of resources)item.addEventListener('dispose',()=>assert.ok(resources.delete(item)))
  disposeScene(scene,surfaces)
  assert.equal(resources.size,0)
  assert.equal(live,0)
  console.log(mode,'PASS 4 routes, normalization, material, dispose')
}
console.log(total,'bytes')
