import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null}})
try {
  const {game:s,resetGame}=await server.ssrLoadModule('/src/state/gameState.ts')
  const {step}=await server.ssrLoadModule('/src/physics/arcadePhysics.ts')
  const {RAMPS,rampHeight}=await server.ssrLoadModule('/src/config/routes.ts')
  const {VEHICLES}=await server.ssrLoadModule('/src/config/constants.ts')
  const reset=()=>resetGame(()=>.42)

  for(const [i,lip] of RAMPS.entries())for(const side of [-1,1]){
    reset()
    s.rampX[i]=0
    Object.assign(s,{distance:lip-2,x:side*1.67,lateralSpeed:side*8,speed:30,nitro:11})
    step(s,side,1/120)
    const onRamp=s.altitude
    assert.ok(onRamp>.8 && !s.airborne)
    step(s,side,1/120)
    assert.ok(s.sideFall && s.airborne && s.vy<=0 && s.altitude>=onRamp-.01)
    for(let j=0;j<65;j++){
      const h=s.altitude
      step(s,side,1/120)
      assert.ok(s.altitude>=0 && s.altitude<=h)
    }
    assert.equal(s.altitude,0)
    assert.ok(!s.airborne && !s.sideFall && !s.jumps && !s.landings && !s.toast)
    assert.equal(s.nitro,11)

    // Menyeberangi tepi dan ujung dalam satu langkah lambat.
    reset()
    s.rampX[i]=0
    Object.assign(s,{distance:lip-.5,x:side*1.7,lateralSpeed:side*8,speed:30})
    s.altitude=rampHeight(s.distance,s.x,s.rampX)
    step(s,side,.05)
    assert.ok(s.sideFall && s.altitude>.95 && !s.jumps)
    reset()
    assert.ok(!s.sideFall && !s.airborne)
  }
  console.log('S1 PASS: 3 ramps, both sides, same-step exit, reset')

  for(const a of [-1,1])for(const b of [-1,1]){
    reset()
    let count=6
    for(let i=0;i<9000 && s.phase==='PLAYING';i++){
      step(s,s.distance<920?a:b,1/120)
      const active=s.rivals.filter((r,k)=>!r.diverted && VEHICLES[k].kind!=='bakso')
      assert.equal(s.racers,1+active.length)
      assert.equal(s.rank,1+active.filter(r=>r.distance>s.distance).length)
      assert.ok(s.racers<=count && s.rank<=s.racers)
      count=s.racers
      if(a<0 && s.distance>=459.27 && s.distance<460){
        assert.ok(s.rivals[4].diverted)
        assert.ok(s.racers<6)
      }
    }
    assert.ok(s.won)
  }
  reset()
  assert.equal(s.racers,6)
  assert.equal(s.rank,6)
  console.log('S2 PASS: ranks and denominators on all four routes')

  const {supportsHDR,targetsComplete}=await server.ssrLoadModule('/src/renderer/effects.ts')
  const gl={isContextLost:()=>false,getExtension:()=>null,getParameter:()=>2048,
    FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus:()=>1}
  assert.equal(supportsHDR(gl,390,844),false)
  gl.getExtension=()=>({})
  assert.equal(supportsHDR(gl,390,844),true)
  assert.equal(supportsHDR(gl,390,4096),false)
  let bound='initial'
  const renderer={getContext:()=>gl,getRenderTarget:()=>bound,setRenderTarget:t=>{bound=t}}
  assert.equal(targetsComplete(renderer,['A','B']),true)
  gl.checkFramebufferStatus=()=>bound==='B'?0:1
  assert.equal(targetsComplete(renderer,['A','B']),false)
  assert.equal(bound,'initial')
  gl.checkFramebufferStatus=()=>{throw Error('Unavailable target')}
  assert.equal(targetsComplete(renderer,['A']),false)
  assert.equal(bound,'initial')
  gl.isContextLost=()=>true
  assert.equal(supportsHDR(gl,390,844),false)
  console.log('S3 PASS: missing HDR, size limit, incomplete target, allocation error, lost context')

  const {createAtmosphere}=await server.ssrLoadModule('/src/renderer/atmosphere.ts')
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),light=new T.DirectionalLight()
  const surfaces={sun:{value:new T.Vector3()},clock:{value:0},texture:()=>null}
  const draw=createAtmosphere(scene,cam,new T.Color(),surfaces)
  Object.assign(s,{phase:'GAMEOVER',won:true,distance:1920})
  draw(s,light)
  const initial=surfaces.sun.value.clone()
  for(let i=0;i<=360;i++){
    s.victoryTime=i/16
    cam.rotation.y=i*Math.PI/180
    draw(s,light)
    assert.ok(initial.equals(surfaces.sun.value))
  }
  reset()
  draw(s,light)
  assert.ok(!initial.equals(surfaces.sun.value))
  console.log('M1 PASS: world direction over 360 degrees and restart')
} finally {await server.close()}
