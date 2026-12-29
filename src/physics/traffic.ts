import { TIME_LIMIT, VEHICLES } from '../config/constants'
import { forkIndex, ribbon, SPLIT } from '../config/forks'
import { GATES, RAMPS, SAFE_ZONE, smooth } from '../config/routes'
import type { GameState } from '../state/gameState'

// Kendaraan menepi di luar aspal sebelum zona pendaratan, lalu masuk lagi
// secara bertahap. Berlaku juga untuk kendaraan yang panjang seperti bus.
export function clearance(z:number) {
  for(const lip of RAMPS) {
    const d=z-lip
    if(d>=-45 && d<=SAFE_ZONE+42)
      return smooth((d+45)/39)*(1-smooth((d-SAFE_ZONE-6)/36))
  }
  return 0
}

export function drive(s:GameState, i:number, dt:number) {
  const r=s.rivals[i], v=VEHICLES[i]
  const t=TIME_LIMIT-s.time, before=r.distance
  const z=before+r.speed*dt
  const ahead=z-s.distance
  let target:number=v.x, rate=1.8
  switch(v.kind) {
    case 'matic':
      if(!r.maneuver && ahead>=35 && ahead<=55 && s.speed>r.speed) {
        r.maneuver=true
        r.signal=1.15
      }
      if(r.signal>0)r.signal=Math.max(0,r.signal-dt)
      else if(r.maneuver && (ahead>10 || ahead< -5))target=3.4
      else if(r.maneuver)target=r.x
      rate=1.42
      break
    case 'truck': target=3.35+.65*Math.sin(t*2.45); break
    case 'bus': target=2.8*Math.sin(.47*t); break
    case 'bakso': target=-3.4+.36*Math.sin(t); break
    case 'pickup': target=3.65*Math.cos(.53*t); break
    case 'angkot': target=-4.6+.37*Math.sin(t*.9); break
  }
  r.distance=z
  const fork=forkIndex(z)
  if(r.diverted && !r.branch)return
  if(fork>=0) {
    const gate=GATES[fork]
    if(!r.branch) {
      r.branch=r.x<0?-1:1
      r.choices[fork]=r.branch
    }
    const side=r.branch
    const chosen=s.choices[fork] || side
    const path=ribbon(z,gate,side,chosen)
    const last=ribbon(before,gate,side,chosen)
    r.x+=path.center-last.center
    const limit=path.half-v.width/2-.2
    r.x=path.center+Math.max(-limit,Math.min(limit,r.x-path.center))
    target=path.center+Math.max(-limit,Math.min(limit,target*.42))
  } else {
    r.branch=0
    const next=GATES.find(g=>z<g-SPLIT && z>g-SPLIT-35)
    if(next)target=(r.x<0?-1:1)*3.55
    const q=clearance(z)
    if(q>0){
      const side=v.x<0?-1:1
      target=target*(1-q)+side*(6.65+v.width/2)*q
      rate=14
    }
  }
  // Rival yang lebih dulu melewati gerbang tetap punya riwayat cabang.
  for(let k=0;k<GATES.length;k++) {
    if(s.choices[k] && r.choices[k] && s.choices[k]!==r.choices[k])r.diverted=true
  }
  r.x+=Math.sign(target-r.x)*Math.min(Math.abs(target-r.x),rate*dt)
}
