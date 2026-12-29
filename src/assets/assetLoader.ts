import * as T from 'three'
// Sejak r188 parser RGBE bernama HDRLoader. Alias lama memicu peringatan.
import { HDRLoader as RGBELoader } from 'three/addons/loaders/HDRLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { files, modelIds, type ModelId } from '../config/assets'
import { BIKE, VEHICLES } from '../config/constants'
import { supportsHDR } from '../renderer/effects'

export type Models=Partial<Record<ModelId,T.Group>>
export type Asphalt={color:T.Texture,normal:T.Texture,roughness:T.Texture}
export type Assets={models:Models,asphalt?:Asphalt,sunset?:T.DataTexture}
export const lacquer={clearcoat:.85,clearcoatRoughness:.15,envMapIntensity:.72}

function dimensions(id:ModelId) {
  if(id==='vario')return {...BIKE,height:1.59}
  if(id==='palm')return {width:5,height:6,length:5}
  if(id==='pine')return {width:3.8,height:7,length:3.8}
  return VEHICLES.find(v=>v.kind===id)!
}

export function normalizeModel(id:ModelId,source:T.Group){
  const rotation=new T.Group()
  rotation.add(source)
  if(id==='truck'||id==='angkot')rotation.rotation.y=Math.PI
  const box=new T.Box3().setFromObject(rotation,true)
  const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3())
  if(!size.toArray().every(a=>Number.isFinite(a)&&a>0))throw Error('Dimensi GLB kosong')
  const {width,height,length}=dimensions(id)
  rotation.position.set(-center.x,-box.min.y,-center.z)
  const model=new T.Group()
  model.name=id
  model.scale.set(width/size.x,height/size.y,length/size.z)
  model.add(rotation)
  const paints=new Map<T.MeshStandardMaterial,T.MeshPhysicalMaterial>()
  const tyres=new Map<T.MeshStandardMaterial,T.MeshPhysicalMaterial>()
  if(id!=='palm' && id!=='pine'){
    source.traverse(node=>{
      if(!(node instanceof T.Mesh))return
      node.userData.imported=true
      const coat=(original:T.Material)=>{
        if(!(original instanceof T.MeshStandardMaterial))return original
        const tyre=/wheel|tyre/i.test(node.name)
        const cache=tyre?tyres:paints
        const cached=cache.get(original)
        if(cached)return cached
        const mat=new T.MeshPhysicalMaterial()
        const physicalDefines=mat.defines
        T.MeshStandardMaterial.prototype.copy.call(mat,original)
        mat.defines=physicalDefines
        mat.setValues({...lacquer,roughness:tyre?.78:.36,metalness:tyre?.1:.21,clearcoat:tyre?.09:.85})
        if(id==='angkot' && !tyre)mat.color.setHex(0x6ebaff)
        cache.set(original,mat)
        return mat
      }
      node.material=Array.isArray(node.material)?node.material.map(coat):coat(node.material)
    })
    new Set([...paints.keys(),...tyres.keys()]).forEach(m=>m.dispose())
  }
  model.updateMatrixWorld(true)
  return model
}

// Hanya minta berkas yang ada saat Vite dimulai. Setiap kegagalan berdiri sendiri.
async function optional<T>(id:keyof typeof files,decode:(response:Response)=>Promise<T>){
  const path=files[id]
  if(!import.meta.env.GAME_ASSETS.includes(path))return
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),9000)
  try{
    const res=await fetch(import.meta.env.BASE_URL+path,{signal:controller.signal})
    if(res.ok && !res.headers.get('content-type')?.includes('text/html'))return await decode(res)
  }catch{ /* Pakai versi prosedural jika jaringan atau dekode gagal. */ }
  finally{clearTimeout(timer)}
}

async function loadRoad(){
  const [color,normal,roughness]=await Promise.all((['color','normal','roughness'] as const).map(id=>
    optional(id,async res=>{
      const image=await createImageBitmap(await res.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none'})
      const map=new T.Texture(image)
      map.flipY=false
      map.wrapS=map.wrapT=T.RepeatWrapping
      if(id==='color')map.colorSpace=T.SRGBColorSpace
      map.needsUpdate=true
      return map
    })))
  if(color&&normal&&roughness)return {color,normal,roughness}
  for(const t of [color,normal,roughness])if(t){t.image.close();t.dispose()}
}

export async function loadAssets():Promise<Assets>{
  const models:Models={}
  const [asphalt,sunset]=await Promise.all([
    loadRoad(),
    optional('sunset',async res=>{
      const data=new RGBELoader().parse(await res.arrayBuffer())
      const map=new T.DataTexture(data.data,data.width,data.height,T.RGBAFormat,data.type)
      map.colorSpace=T.LinearSRGBColorSpace
      map.minFilter=map.magFilter=T.LinearFilter
      map.mapping=T.EquirectangularReflectionMapping
      map.flipY=true
      map.needsUpdate=true
      return map
    }),
    ...modelIds.map(async id=>{
      const model=await optional(id,async res=>{
        const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
        const bytes=await res.arrayBuffer()
        if(new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('GLB')
        const gltf=await new GLTFLoader().parseAsync(bytes,'')
        return normalizeModel(id,gltf.scene)
      })
      if(model)models[id]=model
    }),
  ])
  return {models,asphalt,sunset}
}

export function createLighting(renderer:T.WebGLRenderer,scene:T.Scene,sky?:T.DataTexture){
  let target:T.WebGLRenderTarget|undefined
  let current:boolean|undefined
  function clear(){
    scene.environment=null
    target?.dispose()
    if(current)sky?.dispose()
    target=undefined
    current=undefined
  }
  return {
    clear,
    update(high:boolean){
      const useSky=!!sky && high
      if(current===useSky)return
      clear()
      current=useSky
      if(!supportsHDR(renderer.getContext(),768,768))return
      const pmrem=new T.PMREMGenerator(renderer)
      try{
        if(useSky && sky){
          sky.needsUpdate=true
          target=pmrem.fromEquirectangular(sky)
        }
        else{
          const room=new RoomEnvironment()
          try{target=pmrem.fromScene(room,.04,.1,100,{size:64})}
          finally{room.dispose()}
        }
        scene.environment=target.texture
        scene.environmentIntensity=useSky?.82:.38
      }finally{pmrem.dispose()}
    },
    dispose(){
      if(!current)sky?.dispose()
      clear()
      sky=undefined
    },
  }
}
