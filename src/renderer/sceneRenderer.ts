import * as T from 'three'
import { FINISH } from '../config/constants'
import { forkSlope, routeCenter } from '../config/forks'
import { getElevation, slopeAt, smooth } from '../config/routes'
import { createEntities } from '../entities/entities'
import type { GameState } from '../state/gameState'
import { createTrack } from './track'
import { createScenery } from './scenery'
import { fallbackLow, settings } from '../state/settings'
import { Surfaces } from './surfaces'
import { createAtmosphere } from './atmosphere'
import { createEffects } from './effects'
import {createLighting,type Assets} from '../assets/assetLoader'

// Geometri pool dan material hasil clone dimiliki scene, bukan tiap putaran.
function releaseGPU(scene:T.Scene,surfaces:Surfaces,final=false) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  const textures = new Set<T.Texture>(surfaces.textures())
  if (scene.background instanceof T.Texture) textures.add(scene.background)
  scene.traverse(obj => {
    if (!(obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Sprite)) return
    geometries.add(obj.geometry)
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(m)
  })
  materials.forEach(m => {
    for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value)
    m.dispose()
  })
  const images=new Set<ImageBitmap>()
  textures.forEach(t=>{
    if(final && typeof ImageBitmap!=='undefined' && t.image instanceof ImageBitmap)images.add(t.image)
    t.dispose()
  })
  images.forEach(image=>image.close())
  geometries.forEach(g=>g.dispose())
}

export function disposeScene(scene:T.Scene,surfaces:Surfaces) {
  releaseGPU(scene,surfaces,true)
  surfaces.clear()
  scene.clear()
  scene.background = null
}

export function createRenderer(canvas: HTMLCanvasElement, onLost:()=>void, onRestored:()=>void, assets:Assets) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(65,9/16,.1,240)
  const surfaces=new Surfaces()
  const sky=new T.Color()
  const atmosphere=createAtmosphere(scene,camera,sky,surfaces)
  const light = new T.DirectionalLight(0xffedd6,2.13)
  const daylight = light.color.clone(), sunset = new T.Color(0xff9754)
  light.position.set(-7,10,4)
  scene.add(new T.HemisphereLight(0xfff8ff,0xffc6bc,1.83),light)
  const lighting=createLighting(renderer,scene,assets.sunset)
  for(const map of Object.values(assets.asphalt??{}))map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const track=createTrack(scene,surfaces,assets.asphalt)
  const scenery=createScenery(scene,surfaces,sky,assets.models)
  const entities=createEntities(scene,surfaces,assets.models)
  const effects=createEffects(renderer,scene,camera,surfaces)
  let lost=false
  let quality=settings.quality
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const target=new T.Vector3(), orbit=new T.Vector3(), look=new T.Vector3()
  function resize() {
    if(lost)return
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h)return
    effects.dispose()
    quality=settings.quality
    lighting.update(quality==='HIGH')
    renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='HIGH'?1.5:1))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function contextLost(event:Event){
    event.preventDefault()
    lost=true
    lighting.clear()
    effects.dispose()
    // Lepas listener dan handle dari konteks lama sebelum Three membuat
    // cache baru. Data CPU tetap tersedia untuk diunggah saat pulih.
    releaseGPU(scene,surfaces)
    fallbackLow()
    onLost()
  }
  // Three mendaftarkan pemulihan konteks lebih dulu saat renderer dibuat.
  function contextRestored(){
    lost=false
    resize()
    onRestored()
  }
  canvas.addEventListener('webglcontextlost',contextLost)
  canvas.addEventListener('webglcontextrestored',contextRestored)
  resize()
  return {
    resize,
    get lost(){return lost},
    draw(s:GameState) {
      if(lost || renderer.getContext().isContextLost())return
      if(settings.quality!==quality)resize()
      const shoulder=scenery(s)
      const z=s.distance
      track(s,z,shoulder)
      entities.update(s)
      const bike=entities.bike.position
      const menu=s.phase==='MENU'
      const slope=slopeAt(z,s)
      const downhill=Math.max(0,-slope)*7
      const x=routeCenter(z,s.choices), y=getElevation(z,s)
      const lateral=bike.x-x
      const parking = s.won ? s.distance + bike.z : 0
      const dx=forkSlope(z,s.choices,8)
      const shake=reducedMotion.matches?0:s.shake
      const air=s.altitude*.67
      const behind=6.35+smooth((s.altitude-.45)/2.6)*1.65
      camera.position.set(x+lateral*.92-dx*behind+shake*Math.sin(s.time*114),
        y+3.35+downhill-slope*behind+air+shake*.6*Math.sin(s.time*95),behind-z+parking)
      target.set(x+dx*9+lateral*.81,getElevation(z+9,s)+air*.85,-z-9+parking)
      if(menu){
        camera.position.set(3.05,2.1,4.48)
        target.set(0,1.43,.04)
      } else if(s.won) {
        const blend=smooth(s.victoryTime/1.7)
        const angle=reducedMotion.matches ? -.45 : -Math.max(0,s.victoryTime-.6)*.32
        orbit.set(bike.x+6.35*Math.sin(angle),bike.y+3.1,bike.z+6.35*Math.cos(angle))
        look.copy(bike)
        look.y-=.44
        camera.position.lerp(orbit,blend)
        target.lerp(look,blend)
      }
      camera.lookAt(target)
      const progress=z/FINISH
      light.color.copy(daylight).lerp(sunset,progress)
      atmosphere(s,light)
      if(!effects.draw(s,quality==='HIGH')){
        fallbackLow()
        resize()
        if(!renderer.getContext().isContextLost())effects.draw(s,false)
      }
    },
    async dispose(){
      canvas.removeEventListener('webglcontextlost',contextLost)
      canvas.removeEventListener('webglcontextrestored',contextRestored)
      effects.dispose()
      lighting.dispose()
      disposeScene(scene,surfaces)
      assets.models={}
      assets.asphalt=assets.sunset=undefined
      await renderer.dispose()
    },
  }
}
