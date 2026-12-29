import * as T from 'three'
import { lacquer } from '../assets/assetLoader'

type Pattern='asphalt'|'earth'|'grass'|'sand'|'ash'|'stone'|'wood'|'finish'|'contact'|'glow'
function paint(kind:Pattern) {
  const canvas=document.createElement('canvas')
  const n=kind==='asphalt'?512:kind==='contact'||kind==='glow'?64:256
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d')!
  let seed=51
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  if(kind==='contact'||kind==='glow'){
    const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
    g.addColorStop(0,'white')
    g.addColorStop(.4,kind==='contact'?'#ffffffbd':'#ffffff50')
    g.addColorStop(1,'#ffffff00')
    ctx.fillStyle=g
    ctx.fillRect(0,0,n,n)
  } else {
    const image=ctx.createImageData(n,n)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const noise=random()-.5
      let v=202+noise*82
      const field=Math.sin(x*.18+Math.sin(y*.15)*3)*Math.sin(y*.07)
      switch(kind) {
        case 'asphalt':{
          const lane=(x/n*3)%1
          const track=Math.abs(Math.abs(lane-.5)-.19)
          v=209+noise*102-Math.max(0,1-track*15)*36
          break
        }
        case 'wood': v=165+noise*46+42*Math.sin(y*.7+Math.sin(x*.06+y*.1)*1.4);break
        case 'stone': v=150+noise*66+field*60;break
        case 'grass': v=167+noise*114+field*35;break
        case 'sand': v=219+noise*48+11*Math.sin(y*.42+Math.sin(x*.1));break
        case 'ash': v=185+noise*95+field*16;break
        case 'finish': v=232+noise*44;break
      }
      const i=(x+y*n)*4
      image.data[i]=image.data[i+1]=image.data[i+2]=v
      image.data[i+3]=255
    }
    ctx.putImageData(image,0,0)
    if(kind==='stone') {
      ctx.strokeStyle='#353535'
      for(let i=0;i<11;i++){
        let x=random()*n,y=random()*n
        ctx.beginPath();ctx.moveTo(x,y)
        for(let j=0;j<10;j++)ctx.lineTo(x+=random()*14-7,y+=random()*11)
        ctx.stroke()
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

// Kepemilikan tekstur per renderer, termasuk variasi tanah yang sedang tidak terlihat.
export class Surfaces {
  private maps=new Map<Pattern,T.CanvasTexture>()
  clock={value:0}
  sun={value:new T.Vector3()}
  texture(key:Pattern){
    let map=this.maps.get(key)
    if(!map){map=paint(key);this.maps.set(key,map)}
    return map
  }
  textures(){return this.maps.values()}
  clear(){this.maps.clear()}

  finish(mesh:T.Mesh,kind:'body'|'rubber'|'rock'|'land'|'deck'|'tarp'){
    const painted=(kind==='body'||kind==='tarp')&&!mesh.userData.fabric
    const stone=kind==='rock'||kind==='land', wood=kind==='deck'
    const grain=this.texture(wood?'wood':stone?'stone':'finish')
    const material=painted?new T.MeshPhysicalMaterial(lacquer):new T.MeshStandardMaterial()
    material.setValues({
      vertexColors:true,roughness:painted?.32:.99, metalness:painted?.21:0,
      roughnessMap:grain,bumpMap:stone||wood?grain:null,bumpScale:wood?.045:.11,
    })
    const geo=mesh.geometry
    const xyz=geo.attributes.position, normals=geo.attributes.normal
    const uv=new Float32Array(xyz.count*2)
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i), y=xyz.getY(i), z=xyz.getZ(i)
      uv[2*i]=Math.abs(normals.getX(i))>.7?z*.34:x*.34
      uv[2*i+1]=Math.abs(normals.getY(i))>.7?z*.34:y*.34
    }
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    material.customProgramCacheKey=()=>mesh.userData.fabric?'fabric':kind
    material.onBeforeCompile=shader=>{
      shader.uniforms.sunDir=this.sun
      shader.uniforms.clock=this.clock
      let extra=''
      if(painted)extra=`
        float edge = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight += vec3(1.,.42,.09)*edge*(.24+.65*max(normal.y,0.));
      `
      if(kind==='tarp'||wood||kind==='land')extra+=`
        vec3 L = normalize(mat3(viewMatrix)*sunDir);
        float backlit = max(0.,dot(-normal,L));
        outgoingLight += vSurface.x * vec3(1.,.35,.055)*(.12+.68*backlit);
        if(vSurface.y>.5){
          vec2 p = vMapPlane * 4.;
          vec2 waves = sin(p + sin(p.yx*1.3 + clock*.81)+clock*.6);
          float caustic = pow(max(0.,1.-abs(waves.x+waves.y)),6.);
          outgoingLight += vec3(.24,.56,.52)*caustic;
        }
      `
      shader.vertexShader='attribute vec2 surface; varying vec2 vSurface; varying vec2 vMapPlane;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vSurface=surface; vMapPlane=position.xz;')
      shader.fragmentShader='uniform vec3 sunDir; uniform float clock; varying vec2 vSurface; varying vec2 vMapPlane;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',extra+'\n#include <opaque_fragment>')
    }
    if(!Array.isArray(mesh.material))mesh.material.dispose()
    mesh.material=material
  }

  contact(root:T.Object3D,w:number,d:number) {
    const m=new T.Mesh(new T.PlaneGeometry(w*1.65,d*1.35),new T.MeshBasicMaterial({
      color:0x171025,map:this.texture('contact'),transparent:true,opacity:.78,depthWrite:false,
    }))
    m.rotation.x=-Math.PI/2
    m.position.y=.07
    root.add(m)
    return m
  }
}
