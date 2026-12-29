import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { FINISH, roadCenter } from '../config/constants'
import { getElevation } from '../config/routes'
import type { GameState } from '../state/gameState'
import type { Surfaces } from './surfaces'
import { createGlows } from './lights'

export function supportsHDR(gl:WebGLRenderingContext|WebGL2RenderingContext,w:number,h:number) {
  if(gl.isContextLost() || !(gl.getExtension('EXT_color_buffer_float') ||
    gl.getExtension('EXT_color_buffer_half_float')))return false
  return Math.max(w,h)<=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
}

// Periksa alokasi nyata satu kali, sebelum target dipakai menggambar.
export function targetsComplete(renderer:T.WebGLRenderer,targets:T.WebGLRenderTarget[]){
  const gl=renderer.getContext(), previous=renderer.getRenderTarget()
  try {
    for(const target of targets){
      renderer.setRenderTarget(target)
      if(gl.isContextLost() || gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return false
    }
    return true
  } catch {
    return false
  } finally {
    renderer.setRenderTarget(previous)
  }
}

function createBloom(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,w:number,h:number){
  const base=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType})
  const size=new T.Vector2(Math.ceil(w/2),Math.ceil(h/2))
  const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType}))
  composer.renderToScreen=false
  composer.setPixelRatio(1)
  const render=new RenderPass(scene,camera)
  const bloom=new UnrealBloomPass(size,.87,.42,.85)
  composer.addPass(render)
  composer.addPass(bloom)
  const combine=new T.ShaderMaterial({
    uniforms:{base:{value:base.texture},glow:{value:composer.readBuffer.texture}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform sampler2D base,glow;
    void main(){
      vec3 sceneColor=texture2D(base,coord).rgb;
      vec3 halo=texture2D(glow,coord).rgb;
      // Pertahankan inti lampu merah ketika halo Nitro biru bertumpuk.
      float redCore=smoothstep(1.,1.3,sceneColor.r)*(1.-smoothstep(.01,.08,max(sceneColor.g,sceneColor.b)));
      gl_FragColor=vec4(sceneColor+halo*mix(.6,.035,redCore),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    depthWrite:false,depthTest:false,
  })
  const quad=new FullScreenQuad(combine)
  const black=new T.MeshBasicMaterial({color:0,fog:false})
  // Warna lampu di pass utama tetap rendah. Hanya mask ini yang perlu melewati ambang bloom.
  const redMask=new T.MeshBasicMaterial({color:0xff0000,fog:false})
  redMask.color.multiplyScalar(4.4)
  const masked=new Map<T.Mesh,T.Material|T.Material[]>()
  const hidden:T.Object3D[]=[]
  return {
    valid:targetsComplete(renderer,[base,composer.readBuffer,composer.writeBuffer,
      bloom.renderTargetBright,...bloom.renderTargetsHorizontal,...bloom.renderTargetsVertical]),
    draw(){
      renderer.setRenderTarget(base)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      // Objek solid tetap menulis kedalaman agar pendar tidak menembus kendaraan.
      scene.traverseVisible(o=>{
        if(o instanceof T.Points || o instanceof T.Sprite || o instanceof Reflector ||
           (o instanceof T.Mesh && (o.material.transparent || o.material.side===T.BackSide))){
          hidden.push(o)
          o.visible=false
        } else if(o instanceof T.Mesh && (o.userData.brake || !o.userData.emitter)){
          masked.set(o,o.material)
          o.material=o.userData.brake?redMask:black
        }
      })
      try {
        composer.render()
      } finally {
        masked.forEach((material,mesh)=>mesh.material=material)
        masked.clear()
        for(const obj of hidden)obj.visible=true
        hidden.length=0
      }
      combine.uniforms.glow.value=composer.readBuffer.texture
      quad.render(renderer)
    },
    dispose(){
      render.dispose()
      bloom.dispose()
      composer.dispose()
      quad.dispose()
      combine.dispose()
      base.dispose()
      black.dispose()
      redMask.dispose()
    },
  }
}

// Bidang datar air di keempat diorama. Di lintasan, kolam kecil memakai kaustik saja.
function createMirror(scene:T.Scene,w:number,h:number,clock:Surfaces['clock']){
  const geometry=new T.PlaneGeometry(206,120)
  const mirror=new Reflector(geometry,{textureWidth:Math.ceil(w/2),textureHeight:Math.ceil(h/2),
    clipBias:.003,multisample:0})
  mirror.rotation.x=-Math.PI/2
  const mat=mirror.material as T.ShaderMaterial
  mat.transparent=true
  mat.depthWrite=false
  mat.uniforms.clock=clock
  mat.vertexShader=`
    uniform mat4 textureMatrix;
    varying vec4 reflected;
    varying vec2 surfaceUV;
    void main(){
      surfaceUV=position.xy;
      reflected=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`
  mat.fragmentShader=`
    uniform sampler2D tDiffuse;
    uniform float clock;
    varying vec4 reflected;
    varying vec2 surfaceUV;
    void main(){
      vec2 p=reflected.xy/reflected.w;
      p.x+=.002*sin(surfaceUV.y*4.+clock*1.7+sin(surfaceUV.x));
      vec3 c=texture2D(tDiffuse,p).rgb;
      gl_FragColor=vec4(c*vec3(.83,.92,1.),.37);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  scene.add(mirror)
  return {
    target:mirror.getRenderTarget(),
    place(s:GameState){mirror.position.set(roadCenter(FINISH),getElevation(FINISH,s)-.17,-FINISH-62)},
    dispose(){scene.remove(mirror);mirror.dispose();geometry.dispose()},
  }
}

export function createEffects(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,surfaces:Surfaces){
  const glows=createGlows(scene,surfaces)
  let bloom:ReturnType<typeof createBloom>|undefined
  let mirror:ReturnType<typeof createMirror>|undefined
  function dispose(){
    mirror?.dispose()
    mirror=undefined
    bloom?.dispose()
    bloom=undefined
  }
  return {
    draw(s:GameState,high:boolean){
      glows(high)
      if(!high){
        if(bloom)dispose()
        renderer.render(scene,camera)
        return true
      }
      const {width,height}=renderer.domElement
      if(!bloom){
        if(!supportsHDR(renderer.getContext(),width,height))return false
        bloom=createBloom(renderer,scene,camera,width,height)
        if(!bloom.valid)return false
      }
      if(s.spot && s.distance>FINISH-150){
        if(!mirror){
          mirror=createMirror(scene,width,height,surfaces.clock)
          if(!targetsComplete(renderer,[mirror.target]))return false
        }
        mirror.place(s)
      } else if(mirror){
        mirror.dispose()
        mirror=undefined
      }
      bloom.draw()
      return true
    },
    dispose,
  }
}
