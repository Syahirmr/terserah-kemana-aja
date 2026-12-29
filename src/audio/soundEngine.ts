import type { GameState } from '../state/gameState'
import { settings } from '../state/settings'
import { FINISH, TIME_LIMIT } from '../config/constants'

// Satu graf berukuran tetap. Envelope dijadwalkan pada jam audio, tanpa timer lain.
function createVoices(ctx:AudioContext) {
  const nodes:AudioNode[]=[]
  const sources:AudioScheduledSourceNode[]=[]
  function keep<N extends AudioNode>(node:N) { nodes.push(node);return node }
  function play<N extends AudioScheduledSourceNode>(node:N){
    sources.push(node)
    node.start()
    return keep(node)
  }
  const master=keep(ctx.createGain())
  master.gain.value=.48
  master.connect(ctx.destination)
  function gain(input:AudioNode) {
    const amp=keep(ctx.createGain())
    amp.gain.value=0
    input.connect(amp).connect(master)
    return amp.gain
  }
  function oscillator(type:OscillatorType) {
    const osc=ctx.createOscillator()
    osc.type=type
    return {pitch:osc.frequency,level:gain(play(osc))}
  }
  const samples=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const data=samples.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  function noise(type:BiquadFilterType, q:number) {
    const source=ctx.createBufferSource()
    source.buffer=samples
    source.loop=true
    const filter=keep(ctx.createBiquadFilter())
    filter.type=type
    filter.Q.value=q
    play(source).connect(filter)
    return {pitch:filter.frequency,level:gain(filter)}
  }
  const motor=oscillator('triangle'), exhaust=oscillator('sine')
  const jet=noise('bandpass',.9), air=noise('lowpass',.45), biome=noise('bandpass',.8)
  const bass=oscillator('triangle'), lead=oscillator('sine'), kick=oscillator('sine')
  const impact=noise('lowpass',.6), whoosh=noise('bandpass',1)
  const accents=[oscillator('sine'),oscillator('sine')]
  let nextAccent=0
  function accent(start:number,end:number,volume:number,length:number) {
    hit(accents[nextAccent],start,end,volume,length)
    nextAccent=(nextAccent+1)%accents.length
  }
  let beat=0,next=0, lastJump=0,lastMiss=0, lastShake=0, lastBoost=0, forks=0,ending=false
  type Voice=ReturnType<typeof oscillator>
  function glide(v:Voice,pitch:number,level:number) {
    v.pitch.setTargetAtTime(pitch,ctx.currentTime,.06)
    v.level.setTargetAtTime(level,ctx.currentTime,.055)
  }
  function hit(v:Voice,hz:number,end:number,volume:number,length:number) {
    const at=ctx.currentTime
    v.pitch.cancelScheduledValues(at)
    v.pitch.setValueAtTime(hz,at)
    v.pitch.exponentialRampToValueAtTime(end,at+length)
    v.level.cancelScheduledValues(at)
    v.level.setValueAtTime(0,at)
    v.level.linearRampToValueAtTime(volume,at+.012)
    v.level.exponentialRampToValueAtTime(.0001,at+length)
  }
  const roots=[110,146.83,98,130.81]
  const arp=[1,1.5,2.5,2,1.5,2.25,2,1.25]
  function score(s:GameState) {
    if(ctx.currentTime<next)return
    const energy=Math.max(0,(s.distance-1150)/(FINISH-1150))
    const tempo=ending?76:114+energy*28
    const duration=30/tempo
    const root=roots[Math.floor(beat/8)%4]
    if(beat%2===0) {
      hit(bass,root,root,.115,duration*1.75)
      if(!ending)hit(kick,133,39,.135,.16)
    }
    if(!ending || beat%2===0) {
      const note=root*arp[beat%8]*2
      hit(lead,note,note,ending?.066:.055+energy*.016,duration*(ending?1.9:.92))
    }
    beat++
    next=Math.max(ctx.currentTime,next)+duration
  }
  return {
    update(s:GameState) {
      const speed=s.won?0:s.speed/44
      const rpm=46+speed*92+Math.sin((TIME_LIMIT-s.time)*17)*1.2
      glide(motor,rpm,s.won?0:.065+speed*.05)
      glide(exhaust,rpm*.5,s.won?0:.11)
      glide(jet,1400+speed*1150,s.boost>0&&!s.won?.24:0)
      glide(air,240+speed*1350,.32*speed)
      const coast=s.region==='pantai'
      const swell=.5+.5*Math.sin(ctx.currentTime*(coast?1.32:.63))
      glide(biome,coast?420+480*swell:1000+900*swell,s.region?(coast?.12+.26*swell:.045+.065*swell):0)
      if(s.jumps>lastJump)hit(whoosh,450,2950,.34,.86)
      if(s.boost>lastBoost)accent(115,660,.105,.4)
      if(s.nearMisses>lastMiss)accent(660,1320,.12,.22)
      if(s.shake>lastShake)hit(impact,2000,85,.82,.33)
      const gates=Number(!!s.region)+Number(!!s.spot)
      if(gates>forks)accent(392,784,.14,.34)
      if(s.won&&!ending){
        accent(330,1320,.18,.83)
        ending=true
        next=ctx.currentTime+.45
        beat=0
      }
      lastJump=s.jumps;lastMiss=s.nearMisses;lastShake=s.shake;lastBoost=s.boost;forks=gates
      score(s)
    },
    dispose(){
      for(const source of sources)source.stop()
      for(const node of nodes)node.disconnect()
    },
  }
}

export function createSoundEngine() {
  let ctx:AudioContext|undefined
  let voices:ReturnType<typeof createVoices>|undefined
  let playing=false
  function unlock(){
    if(settings.muted || !window.AudioContext || (ctx && !playing))return
    try {
      if(!ctx){ctx=new AudioContext();playing=true}
      if(ctx.state!=='running')void ctx.resume().catch(()=>{})
    } catch { /* Game tetap bisa dimainkan jika browser memblokir audio. */ }
  }
  function reset(){
    voices?.dispose()
    voices=undefined
  }
  function update(s:GameState) {
    if(!ctx)return
    const active=!settings.muted && !document.hidden && (s.phase==='PLAYING'||s.won)
    if(active!==playing){
      playing=active
      if(active)void ctx.resume().catch(()=>{})
      else void ctx.suspend().catch(()=>{})
    }
    if(!active)return
    voices??=createVoices(ctx)
    voices.update(s)
  }
  return {unlock,update,reset,dispose(){
    reset()
    if(ctx)void ctx.close().catch(()=>{})
    ctx=undefined
  }}
}
