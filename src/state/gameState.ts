import { BOOST_COST, BOOST_SECONDS, QUOTES, VEHICLES, ROCKS, TIME_LIMIT } from '../config/constants'
import { rampLanes, type Region, type Spot } from '../config/routes'
import { collect } from './collection'

type Phase = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER'

function initialRivals() {
  return VEHICLES.map(v => ({
    x: Number(v.x), distance: Number(v.start), speed: v.speed,
    signal: 0, maneuver: false, branch: 0, choices: [0,0], diverted: false,
    contact: false,
    closest: Infinity,
  }))
}

function initialState(random = Math.random) {
  return {
    phase: 'MENU' as Phase, won: false,
    rank: 6, racers: 6, time: TIME_LIMIT, distance: 0, speed: 0,
    region: null as Region | null, spot: null as Spot | null,
    choices: [0,0], rampX: rampLanes(random), quote: QUOTES[Math.floor(random()*QUOTES.length)],
    pendingLine: '', bounce: 0,
    toast: '', toastTime: 0, victoryTime: 0,
    altitude: 0, vy: 0, airborne: false, sideFall: false, jumps: 0, landings: 0,
    x: 0, lateralSpeed: 0, roll: 0, nitro: 60, boost: 0,
    reaction: '', reactionTime: 0, shake: 0, nearMisses: 0,
    rivals: initialRivals(), hitRocks: ROCKS.map(() => false),
  }
}

export type GameState = ReturnType<typeof initialState>
export const game = initialState()

export function resetGame(random = Math.random) {
  Object.assign(game, initialState(random))
  game.phase = 'PLAYING'
}

export function togglePause() {
  if (game.phase === 'PLAYING') game.phase = 'PAUSED'
  else if (game.phase === 'PAUSED') game.phase = 'PLAYING'
}

export function gaspol() {
  if (game.phase !== 'PLAYING' || game.nitro < BOOST_COST || game.boost > 0) return
  game.nitro -= BOOST_COST
  game.boost = BOOST_SECONDS
}

export function endRace(state: GameState, won: boolean) {
  state.phase = 'GAMEOVER'
  state.won = won
  if (won && state.spot) collect(state.spot)
}
