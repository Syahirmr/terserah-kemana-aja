import {
  BIKE, BOOST_SPEED, CRUISE, FINISH, MAX_DT, NEAR_GAP, VEHICLES,
  ROCK, ROCKS, TIME_LIMIT,
} from '../config/constants'
import { APPROACH, GATES, LIP, options, RAMPS, rampHeight, routeName, slopeAt, widthAt } from '../config/routes'
import { endRace, type GameState } from '../state/gameState'

function crash(s: GameState) {
  s.speed *= 0.31
  s.boost = 0
  s.shake = 0.32
  s.reaction = 'PELAN-PELAN SAYANG!'
  s.reactionTime = 1.4
}

function reward(s: GameState) {
  s.nitro = Math.min(100, s.nitro + 32)
  s.reaction = s.nearMisses++ % 2 ? 'Gas terus!' : 'Wih jago!'
  s.reactionTime = 1.25
}

function updateRivals(s: GameState, dt: number) {
  const elapsed = TIME_LIMIT - s.time
  s.rank = 1
  s.rivals.forEach((r, i) => {
    const vehicle = VEHICLES[i]
    const overlapZ = (BIKE.length + vehicle.length) / 2
    const lane = (i + Math.floor((elapsed + i * 0.7) / (6.5 + i * 0.4))) % 3
    const target = (lane - 1) * 3.8
    r.x += Math.sign(target - r.x) * Math.min(Math.abs(target - r.x), dt * 1.9)
    r.distance += r.speed * dt
    const ahead = r.distance - s.distance
    if (ahead > 0) s.rank++
    const gap = Math.abs(r.x - s.x) - (BIKE.width + vehicle.width) / 2

    // Catat jarak terkecil selama kedua AABB tumpang tindih di sumbu trek.
    // Hadiah baru diberikan saat seluruh motor sudah melewati rival.
    if (Math.abs(ahead) <= overlapZ) {
      r.closest = Math.min(r.closest, gap)
      if (gap <= 0 && !r.contact && s.altitude < vehicle.height + rampHeight(r.distance)) {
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

function crossGates(s: GameState, before: number, oldX: number) {
  const gate = s.region ? GATES[1] : GATES[0]
  if (s.spot) return
  if (before < gate - APPROACH && s.distance >= gate - APPROACH) {
    s.reaction = s.region ? 'Beb, pilih yang mana?' : 'Terserah kamu aja!'
    s.reactionTime = 2.1
  }
  if (before >= gate || s.distance < gate) return
  const x = oldX + (s.x - oldX) * (gate - before) / (s.distance - before)
  const side = x < 0 ? 0 : 1
  if (s.region) s.spot = options[s.region][side]
  else s.region = options.start[side]
  s.toast = 'OTW ' + routeName(s.spot ?? s.region).toUpperCase() + '!'
  s.toastTime = 2
}

function jump(s: GameState, before: number, dt: number) {
  const lip = RAMPS[s.jumps]
  if (before < lip && s.distance >= lip) {
    s.airborne = true
    s.jumps++
    s.altitude = LIP
    s.vy = 8.2
    s.reaction = 'BEB, KITA TERBANG?!'
    s.reactionTime = 1.15
    dt *= (s.distance - lip) / (s.distance - before)
  }
  if (!s.airborne) {
    s.altitude = rampHeight(s.distance)
    return
  }
  const gravity = 15
  s.altitude += s.vy * dt - gravity * dt * dt / 2
  s.vy -= gravity * dt
  if (s.altitude > 0) return
  s.airborne = false
  s.altitude = s.vy = 0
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
  s.lateralSpeed += (steering * 8.5 - s.lateralSpeed) * (1 - Math.exp(-17 * dt))
  const limit = (widthAt(s.distance) - BIKE.width) / 2
  s.x = Math.max(-limit, Math.min(limit, s.x + s.lateralSpeed * dt))
  if (Math.abs(s.x) >= limit) s.lateralSpeed = 0
  s.roll += (-s.lateralSpeed * 0.046 - s.roll) * (1 - Math.exp(-10 * dt))

  const target = s.boost > 0 ? BOOST_SPEED : CRUISE - 31 * slopeAt(s.distance, s)
  s.speed += Math.max(-14 * dt, Math.min(target - s.speed, (s.boost > 0 ? 23 : 8) * dt))
  s.boost = Math.max(0, s.boost - dt)
  s.distance = Math.min(FINISH, s.distance + s.speed * dt)
  s.time = Math.max(0, s.time - dt)
  crossGates(s, before, oldX)
  jump(s, before, dt)
  updateRivals(s, dt)
  ROCKS.forEach(([x, z], i) => {
    if (s.altitude < 1.26 && !s.hitRocks[i] && Math.abs(z - s.distance) <= (ROCK.length + BIKE.length) / 2
      && Math.abs(x - s.x) <= (ROCK.width + BIKE.width) / 2) {
      s.hitRocks[i] = true
      crash(s)
    }
  })
  if (s.distance >= FINISH || s.time <= 0) endRace(s, s.distance >= FINISH)
}
