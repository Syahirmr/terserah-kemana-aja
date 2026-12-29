import { roadCenter, TRACK_WIDTH } from './constants'
import { GATES, smooth } from './routes'

export const SPLIT = 120
export const RETURN = 108
export const TIP = 1.05
export const SIDES = [-1,1] as const

export function forkIndex(z:number) {
  return GATES.findIndex(g => z >= g-SPLIT && z < g+RETURN)
}

// Koordinat lateral relatif terhadap roadCenter. Satu profil untuk aspal,
// batas fisika, arah kendaraan, kamera dan ruang bebas di bahu jalan.
export function ribbon(z:number, gate:number, side:number, chosen:number) {
  const t = Math.max(0, Math.min(1,(z-gate+SPLIT)/SPLIT))
  const exit = smooth((z-gate)/RETURN)
  const half = 3.75 + .75*smooth(t) + (TRACK_WIDTH/2-4.5)*exit
  const offset = half + 12*t*(2-t)
  const center = side * (side===chosen ? offset*(1-exit) : offset+64*exit)
  return {center,half}
}

export function routeCenter(z:number, choices:number[]) {
  const i=forkIndex(z)
  if(i<0 || !choices[i]) return roadCenter(z)
  const gate=GATES[i], side=choices[i]
  // Gunakan tepi dalam saat pertama membelah supaya kamera tidak meloncat 3,75 m.
  const path=ribbon(z,gate,side,side)
  return roadCenter(z)+path.center-side*3.75*(1-smooth((z-gate+SPLIT)/48))
}

export function forkSlope(z:number,choices:number[],ahead=1) {
  const base=(roadCenter(z+ahead)-roadCenter(z))/ahead
  const i=forkIndex(z)
  if(i<0 || !choices[i])return base
  // Saat cabang terkunci, putar motor dan kamera bertahap selama 14 m.
  const slope=(routeCenter(z+ahead,choices)-routeCenter(z,choices))/ahead
  return base+(slope-base)*smooth((z-GATES[i]+SPLIT)/14)
}

export function shoulderX(z:number,side:number,choices:number[]) {
  const i=forkIndex(z)
  if(i<0)return null
  const gate=GATES[i]
  const outer=ribbon(z,gate,side,choices[i])
  return outer.center+side*outer.half
}
