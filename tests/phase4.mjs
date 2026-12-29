import assert from 'node:assert/strict'
import {createServer} from 'vite'

// Gunakan modul game asli, tanpa port HTTP. Penghitung ini memeriksa kepemilikan
// simpul, bukan kualitas suara atau volume perangkat.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null}})
const saved=new Map()
let contexts=0, sources=0, connected=0, envelopes=0, ctx
const accents=[]
class Param {
  cancelScheduledValues(){}
  setValueAtTime(hz){if([115,660,392,330].includes(hz))accents.push([hz,this])}
  linearRampToValueAtTime(){}
  exponentialRampToValueAtTime(value){assert.ok(value>0);envelopes++}
  setTargetAtTime(value){assert.ok(Number.isFinite(value))}
}
class Node {
  frequency=new Param()
  gain=new Param()
  Q=new Param()
  connect(next){assert.ok(!this.link);this.link=true;connected++;return next}
  disconnect(){assert.ok(this.link);this.link=false;connected--}
  start(){sources++}
  stop(){sources--}
}
class Context {
  sampleRate=8000
  currentTime=0
  state='running'
  destination={}
  constructor(){contexts++;ctx=this}
  createGain(){return new Node()}
  createBiquadFilter(){return new Node()}
  createOscillator(){return new Node()}
  createBufferSource(){return new Node()}
  createBuffer(_,n){return {getChannelData:()=>new Float32Array(n)}}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
}
try{
  globalThis.window={AudioContext:Context}
  globalThis.AudioContext=Context
  globalThis.document={hidden:false}
  globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)}
  const {settings,toggleSetting}=await server.ssrLoadModule('/src/state/settings.ts')
  const {createSoundEngine}=await server.ssrLoadModule('/src/audio/soundEngine.ts')
  const {game,resetGame,togglePause}=await server.ssrLoadModule('/src/state/gameState.ts')
  const audio=createSoundEngine()
  audio.update(game)
  assert.equal(contexts,0)
  toggleSetting('quality')
  toggleSetting('muted')
  assert.deepEqual(JSON.parse(saved.get('vario-rush.settings.v1')),{quality:'HIGH',muted:true})
  audio.unlock()
  assert.equal(contexts,0)
  toggleSetting('muted')
  audio.unlock()
  audio.update(game)
  assert.equal(ctx.state,'suspended')
  for(let n=0;n<30;n++){
    resetGame()
    audio.update(game)
    assert.equal(ctx.state,'running')
    assert.equal(sources,12)
    accents.length=0
    const links=connected
    togglePause()
    audio.update(game)
    assert.equal(ctx.state,'suspended')
    togglePause()
    for(const event of [{boost:2},{jumps:1},{nearMisses:1},{shake:.3},{region:'gunung'},{spot:'ciwidey'},{won:true,phase:'GAMEOVER'}]){
      const start=envelopes
      Object.assign(game,event)
      audio.update(game)
      assert.ok(envelopes>start)
    }
    assert.deepEqual(accents.map(([hz])=>hz),[115,660,392,392,330])
    assert.notEqual(accents[0][1],accents[1][1])
    accents.forEach(([,param],i)=>assert.equal(param,accents[i%2][1]))
    document.hidden=true
    audio.update(game)
    assert.equal(ctx.state,'suspended')
    document.hidden=false
    ctx.currentTime+=1
    audio.update(game)
    assert.equal(ctx.state,'running')
    toggleSetting('muted')
    audio.update(game)
    assert.equal(ctx.state,'suspended')
    toggleSetting('muted')
    audio.update(game)
    assert.equal(connected,links)
    audio.reset()
    assert.equal(sources,0)
    assert.equal(connected,0)
  }
  assert.equal(settings.muted,false)
  assert.equal(contexts,1)
  audio.dispose()
  assert.equal(ctx.state,'closed')
  console.log('PASS: settings, 30 audio resets, 1 context, 0 sources/connections')
}finally{
  await server.close()
}
