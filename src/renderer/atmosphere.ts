import * as T from 'three'
import type { GameState } from '../state/gameState'
import { FINISH, TIME_LIMIT } from '../config/constants'
import type { Surfaces } from './surfaces'

export function createAtmosphere(scene:T.Scene, camera:T.Camera, sky:T.Color, surfaces:Surfaces){
  const fog=new T.FogExp2(0xffc491,.014)
  scene.fog=fog
  const dome=new T.Mesh(new T.SphereGeometry(185,32,16),new T.ShaderMaterial({
    uniforms:{sky:{value:sky},haze:{value:fog.color},sunDir:surfaces.sun},
    side:T.BackSide, depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform vec3 sky,haze,sunDir;
      void main(){
        vec3 d=normalize(direction);
        float h=smoothstep(-.085,.57,d.y);
        vec3 light=mix(haze,sky,h);
        light=mix(light,sky*vec3(.42,.51,.78),smoothstep(.21,.72,d.y));
        float r=length(d-sunDir);
        vec3 warm=vec3(1.,.52,.14);
        light+=warm*(.22*exp(-r*3.)+1.4*exp(-r*13.));
        light+=vec3(5.,3.6,1.5)*(1.-smoothstep(.068,.071,r));
        // Sinar aditif di bawah matahari tanpa pass tambahan.
        vec2 delta=vec2(d.x*sunDir.z-d.z*sunDir.x,d.y-sunDir.y);
        float a=atan(delta.x,-delta.y);
        float rays=pow(.5+.5*sin(a*19.+sin(a*9.)*2.),4.);
        light+=warm*.135*rays*smoothstep(.05,.14,r)*(1.-smoothstep(.2,.58,r))*smoothstep(.02,.18,-delta.y);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder=-100
  scene.add(dome)
  const vertices=new T.BufferAttribute(new Float32Array(72*3),3)
  const particles=new T.Points(new T.BufferGeometry().setAttribute('position',vertices),
    new T.PointsMaterial({map:surfaces.texture('glow'),size:.16,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,opacity:.65}))
  particles.frustumCulled=false
  scene.add(particles)
  let sunLocked=false
  return (s:GameState,light:T.DirectionalLight)=>{
    dome.position.copy(camera.position)
    const progress=s.distance/FINISH, menu=s.phase==='MENU'
    const sun=surfaces.sun.value
    // Ambil orientasi terakhir di garis finis, lalu biarkan kamera mengorbit sendiri.
    if(!s.won || !sunLocked)
      sun.set(menu?21:14,menu?28:48-23*progress,-135).normalize().applyQuaternion(camera.quaternion)
    sunLocked=s.won
    light.position.set(-5,11-7*progress,3)
    fog.density=.013+(s.region==='gunung'?.0025:0)+.001*progress
    const t=TIME_LIMIT-s.time+s.victoryTime
    surfaces.clock.value=t
    const splash=s.region==='pantai'||s.won
    particles.material.color.setHex(splash?0xc2faff:0xffdb9d)
    particles.position.copy(camera.position)
    particles.quaternion.copy(camera.quaternion)
    for(let i=0;i<vertices.count;i++){
      const age=(t*.38+i*.618)%1
      const height=splash?-2+Math.sin(age*Math.PI)*(1.3+i%3):Math.sin(i*38+t*.54)*3
      vertices.setXYZ(i,Math.sin(i*53+t*.13)*6,height,-2-((i*7.73+s.distance*.84)%22))
    }
    vertices.needsUpdate=true
  }
}
