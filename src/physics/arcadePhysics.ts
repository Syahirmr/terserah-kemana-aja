import {
  BIKE, BOOST_SPEED, CRUISE, FINISH, MAX_DT, NEAR_GAP, RIVAL,
  ROCK, ROCKS, TIME_LIMIT, TRACK_WIDTH,
} from '../config/constants'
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
  const overlapZ = (BIKE.length + RIVAL.length) / 2
  s.rank = 1
  s.rivals.forEach((r, i) => {
    const lane = (i + Math.floor((elapsed + i * 0.7) / (6.5 + i * 0.4))) % 3
    const target = (lane - 1) * 3.8
    r.x += Math.sign(target - r.x) * Math.min(Math.abs(target - r.x), dt * 1.9)
    r.distance += r.speed * dt
    const ahead = r.distance - s.distance
    if (ahead > 0) s.rank++
    const gap = Math.abs(r.x - s.x) - (BIKE.width + RIVAL.width) / 2

    // Catat jarak terkecil selama kedua AABB tumpang tindih di sumbu trek.
    // Hadiah baru diberikan saat seluruh motor sudah melewati rival.
    if (Math.abs(ahead) <= overlapZ) {
      r.closest = Math.min(r.closest, gap)
      if (gap <= 0 && !r.contact) {
        crash(s)
        r.contact = true
      }
    } else {
      if (ahead < 0 && !r.contact && r.closest <= NEAR_GAP) reward(s)
      r.closest = Infinity
      r.contact = false
      if (ahead > overlapZ && ahead < 11 && Math.abs(r.x - s.x) < 1)
        s.nitro = Math.min(100, s.nitro + dt * 6)
    }
  })
}

export function step(s: GameState, steering: number, rawDt: number) {
  if (s.phase !== 'PLAYING') return
  const dt = Math.min(rawDt, MAX_DT, s.time)
  s.reactionTime = Math.max(0, s.reactionTime - dt)
  s.shake = Math.max(0, s.shake - dt)
  s.lateralSpeed += (steering * 8.5 - s.lateralSpeed) * (1 - Math.exp(-17 * dt))
  const limit = (TRACK_WIDTH - BIKE.width) / 2
  s.x = Math.max(-limit, Math.min(limit, s.x + s.lateralSpeed * dt))
  if (Math.abs(s.x) >= limit) s.lateralSpeed = 0
  s.roll += (-s.lateralSpeed * 0.046 - s.roll) * (1 - Math.exp(-10 * dt))

  const target = s.boost > 0 ? BOOST_SPEED : CRUISE
  s.speed += Math.max(-14 * dt, Math.min(target - s.speed, (s.boost > 0 ? 23 : 8) * dt))
  s.boost = Math.max(0, s.boost - dt)
  s.distance = Math.min(FINISH, s.distance + s.speed * dt)
  s.time = Math.max(0, s.time - dt)
  updateRivals(s, dt)
  ROCKS.forEach(([x, z], i) => {
    if (!s.hitRocks[i] && Math.abs(z - s.distance) <= (ROCK.length + BIKE.length) / 2
      && Math.abs(x - s.x) <= (ROCK.width + BIKE.width) / 2) {
      s.hitRocks[i] = true
      crash(s)
    }
  })
  if (s.distance >= FINISH || s.time <= 0) endRace(s, s.distance >= FINISH)
}
