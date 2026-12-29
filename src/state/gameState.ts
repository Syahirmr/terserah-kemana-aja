import { BOOST_COST, BOOST_SECONDS, VEHICLES, ROCKS, TIME_LIMIT } from '../config/constants'
import type { Region, Spot } from '../config/routes'
import { collect } from './collection'

type Phase = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAMEOVER'

function initialRivals() {
  return VEHICLES.map((_, i) => ({
    x: [-3.8, 0, 3.8, -3.8, 0][i],
    distance: 11 + i * 11,
    speed: 24 + i * 1.25,
    contact: false,
    closest: Infinity,
  }))
}

function initialState() {
  return {
    phase: 'MENU' as Phase, won: false,
    rank: 6, time: TIME_LIMIT, distance: 0, speed: 0,
    region: null as Region | null, spot: null as Spot | null,
    toast: '', toastTime: 0, victoryTime: 0,
    altitude: 0, vy: 0, airborne: false, jumps: 0, landings: 0,
    x: 0, lateralSpeed: 0, roll: 0, nitro: 60, boost: 0,
    reaction: '', reactionTime: 0, shake: 0, nearMisses: 0,
    rivals: initialRivals(), hitRocks: ROCKS.map(() => false),
  }
}

export type GameState = ReturnType<typeof initialState>
export const game = initialState()

export function resetGame() {
  Object.assign(game, initialState())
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
