import {
  BIKE, BOOST_SPEED, CRUISE, FINISH, MAX_DT, NEAR_GAP, VEHICLES,
  ROCK, ROCKS,
} from '../config/constants'
import { GATES, LIP, options, RAMPS, RAMP_WIDTH, rampExit, rampHeight, routeName, slopeAt, widthAt } from '../config/routes'
import { forkIndex, ribbon, SPLIT, TIP } from '../config/forks'
import { endRace, type GameState } from '../state/gameState'
import { clearance, drive } from './traffic'
import { story } from './story'

function crash(s: GameState) {
  // Satu benturan per guncangan, termasuk saat dua kendaraan berimpitan.
  if (s.shake > 0) return
  s.speed *= .31
  s.boost = 0
  s.shake = .32
  s.reaction = 'PELAN-PELAN SAYANG!'
  s.reactionTime = 1.4
}

function reward(s: GameState) {
  s.nitro = Math.min(100, s.nitro + 32)
  if (s.reactionTime===0) {
    s.reaction = s.nearMisses % 2 ? 'Gas terus!' : 'Wih jago!'
    s.reactionTime = 1.25
  }
  s.nearMisses++
}

function updateRivals(s: GameState, dt: number) {
  s.rank = 1
  s.racers = 1
  const safe=clearance(s.distance)===1
  s.rivals.forEach((r, i) => {
    const vehicle = VEHICLES[i]
    const overlapZ = (BIKE.length + vehicle.length) / 2
    drive(s,i,dt)
    const ahead = r.distance - s.distance
    if (!r.diverted && vehicle.kind!=='bakso') {
      s.racers++
      if(ahead>0)s.rank++
    }
    if (safe || r.diverted || clearance(r.distance)===1) {
      r.contact=false
      r.closest=Infinity
      return
    }
    const gap = Math.abs(r.x - s.x) - (BIKE.width + vehicle.width) / 2
    if (Math.abs(ahead) <= overlapZ) {
      r.closest = Math.min(r.closest, gap)
      if (gap <= 0 && !r.contact && s.altitude < vehicle.height) {
        crash(s)
        r.contact = true
      }
    } else {
      if (ahead < 0 && !r.contact && r.closest > 0 && r.closest <= NEAR_GAP) reward(s)
      r.closest = Infinity
      r.contact = false
      if (ahead > overlapZ && ahead < 11 && Math.abs(r.x - s.x) < 1)
        s.nitro = Math.min(100, s.nitro + dt * 6)
    }
  })
}

function steer(s:GameState, steering:number, before:number, dt:number) {
  const z=s.distance, oldX=s.x
  let center=0, half=widthAt(z)/2
  const i=forkIndex(z)
  if(s.bounce<=0) s.lateralSpeed+=(steering*8.5-s.lateralSpeed)*(1-Math.exp(-17*dt))
  s.bounce=Math.max(0,s.bounce-dt)
  s.x+=s.lateralSpeed*dt
  if(i>=0) {
    const gate=GATES[i]
    if(!s.choices[i]) {
      const atTip=before<gate-SPLIT ? oldX+(s.x-oldX)*(gate-SPLIT-before)/(z-before) : s.x
      const side=atTip<0?-1:1
      s.choices[i]=side
      if(Math.abs(atTip)<TIP) {
        s.x=side*TIP
        s.lateralSpeed=side*4.5
        s.bounce=.18
        s.shake=.18
        s.speed*=.85
        s.reaction='BEB, AWAS PEMBATAS!'
        s.reactionTime=1.5
      }
    }
    const side=s.choices[i]
    const path=ribbon(z,gate,side,side)
    center=path.center
    half=path.half
    s.x+=center-ribbon(before,gate,side,side).center
    if(before<gate && z>=gate) {
      const choice=side<0 ? 0 : 1
      if (!i) s.region=options.start[choice]
      else if (s.region) s.spot=options[s.region][choice]
      const name=s.spot ?? s.region
      if(name) {
        s.toast='OTW '+routeName(name).toUpperCase()+'!'
        s.toastTime=2
      }
    }
  }
  const limit=half-BIKE.width/2
  if(Math.abs(s.x-center)>limit) {
    s.x=center+Math.sign(s.x-center)*limit
    s.lateralSpeed=0
  }
  s.roll+=(-s.lateralSpeed*.046-s.roll)*(1-Math.exp(-10*dt))
}

function launch(s:GameState,before:number,oldX:number,dt:number) {
  const exit=rampExit(before,s.distance,oldX,s.x,s.rampX)
  if(exit){
    s.airborne=s.sideFall=true
    s.altitude=exit.height
    s.vy=0
    return dt*(1-exit.fraction)
  }
  for(const [i,lip] of RAMPS.entries()) {
    if(before>=lip || s.distance<lip)continue
    const fraction=(lip-before)/(s.distance-before)
    if(Math.abs(oldX+(s.x-oldX)*fraction-s.rampX[i])>RAMP_WIDTH/2)continue
    s.airborne = true
    s.jumps++
    s.altitude = LIP
    s.vy = 8.2
    s.reaction = 'BEB, KITA TERBANG?!'
    s.reactionTime = 1.15
    return dt*(1-fraction)
  }
  s.altitude = rampHeight(s.distance,s.x,s.rampX)
  return 0
}

function jump(s: GameState, before: number, oldX:number, dt: number) {
  if(!s.airborne)dt=launch(s,before,oldX,dt)
  if(!s.airborne)return
  const gravity = 15
  s.altitude += s.vy * dt - gravity * dt * dt / 2
  s.vy -= gravity * dt
  if (s.altitude > 0) return
  s.airborne = false
  s.altitude = s.vy = 0
  if(s.sideFall){
    s.sideFall=false
    return
  }
  s.landings++
  s.nitro = Math.min(100, s.nitro + 15)
  s.toast = 'MENDARAT! +15% NITRO'
  s.toastTime = 1.2
}

export function step(s: GameState, steering: number, rawDt: number) {
  if (s.phase !== 'PLAYING') return
  const dt = Math.min(rawDt, MAX_DT, s.time)
  const before = s.distance, oldX = s.x
  s.toastTime = Math.max(0, s.toastTime - dt)
  s.reactionTime = Math.max(0, s.reactionTime - dt)
  s.shake = Math.max(0, s.shake - dt)
  const target = s.boost > 0 ? BOOST_SPEED : CRUISE - 31 * slopeAt(s.distance, s)
  s.speed += Math.max(-14 * dt, Math.min(target - s.speed, (s.boost > 0 ? 23 : 8) * dt))
  s.boost = Math.max(0, s.boost - dt)
  s.distance = Math.min(FINISH, s.distance + s.speed * dt)
  s.time = Math.max(0, s.time - dt)
  steer(s,steering,before,dt)
  jump(s,before,oldX,dt)
  updateRivals(s,dt)
  ROCKS.forEach(([x,z],i) => {
    if (!s.hitRocks[i] && Math.abs(z - s.distance) <= (ROCK.length + BIKE.length) / 2
      && Math.abs(x - s.x) <= (ROCK.width + BIKE.width) / 2) {
      s.hitRocks[i] = true
      crash(s)
    }
  })
  story(s,before)
  if (s.distance >= FINISH || s.time <= 0) endRace(s, s.distance >= FINISH)
}
