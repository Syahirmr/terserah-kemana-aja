import * as T from 'three'
import { FINISH } from '../config/constants'
import { forkSlope, routeCenter } from '../config/forks'
import { getElevation, slopeAt, smooth } from '../config/routes'
import { createEntities } from '../entities/entities'
import type { GameState } from '../state/gameState'
import { createTrack } from './track'
import { createScenery } from './scenery'

// Geometri pool dan material hasil clone dimiliki scene, bukan tiap putaran.
export function disposeScene(scene: T.Scene) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  const textures = new Set<T.Texture>()
  if (scene.background instanceof T.Texture) textures.add(scene.background)
  scene.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    geometries.add(obj.geometry)
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(m)
  })
  materials.forEach(m => {
    if ('map' in m && m.map instanceof T.Texture) textures.add(m.map)
    m.dispose()
  })
  textures.forEach(t=>t.dispose())
  geometries.forEach(g=>g.dispose())
  scene.clear()
  scene.background = null
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(65,9/16,.1,240)
  scene.fog = new T.Fog(0xffc195,27,142)
  const light = new T.DirectionalLight(0xffedd6,2.13)
  const daylight = light.color.clone(), sunset = new T.Color(0xff9754)
  light.position.set(-7,10,4)
  scene.add(new T.HemisphereLight(0xfff8ff,0xffc6bc,1.83),light)
  const sun = new T.Mesh(new T.CircleGeometry(11,48),new T.MeshBasicMaterial({color:0xffed9d,fog:false}))
  scene.add(sun)
  const track=createTrack(scene)
  const scenery=createScenery(scene)
  const entities=createEntities(scene)
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const target=new T.Vector3(), orbit=new T.Vector3(), look=new T.Vector3()
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w || !h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  resize()
  return {
    resize,
    draw(s:GameState) {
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
      sun.position.set(menu?21:14,menu?28:48-23*progress,-135).applyQuaternion(camera.quaternion).add(camera.position)
      sun.quaternion.copy(camera.quaternion)
      renderer.render(scene,camera)
    },
    dispose(){
      disposeScene(scene)
      renderer.dispose()
    },
  }
}
