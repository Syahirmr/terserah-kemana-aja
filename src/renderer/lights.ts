import * as T from 'three'
import type { Surfaces } from './surfaces'

// Hanya emitter bertanda yang menyumbang warna pada pass bloom.
export function emitter(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,color:number,intensity=6){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,.07),new T.MeshBasicMaterial({color}))
  mesh.position.set(x,y,z)
  mesh.userData.emitter=true
  mesh.material.color.multiplyScalar(intensity)
  parent.add(mesh)
  return mesh
}

export function createGlows(scene:T.Scene,surfaces:Surfaces){
  const lamps:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]=[]
  scene.traverse(o=>{if(o instanceof T.Mesh && o.userData.emitter)lamps.push(o)})
  const halos=lamps.map(lamp=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:surfaces.texture('glow'),transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,opacity:.62}))
    sprite.position.z=.09
    sprite.scale.setScalar(1.02)
    lamp.add(sprite)
    return {sprite,lamp}
  })
  return (high:boolean)=>{
    for(const {sprite,lamp} of halos){
      const c=lamp.material.color
      sprite.visible=!high && Math.max(c.r,c.g,c.b)>1
      if(sprite.visible)sprite.material.color.copy(c).multiplyScalar(.3)
    }
  }
}
