import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Uji deterministik dengan modul game sebenarnya, tanpa membuka port HTTP.
const server = await createServer({ server: { middlewareMode: true, hmr: false } })
try {
  const { game, resetGame, gaspol, togglePause } = await server.ssrLoadModule('/src/state/gameState.ts')
  const { step } = await server.ssrLoadModule('/src/physics/arcadePhysics.ts')
  const { badge } = await server.ssrLoadModule('/src/state/collection.ts')
  const { getElevation, slopeAt, widthAt, GATES, RAMPS } = await server.ssrLoadModule('/src/config/routes.ts')
  const { FINISH, TIME_LIMIT, TRACK_WIDTH } = await server.ssrLoadModule('/src/config/constants.ts')
  assert.equal(game.phase, 'MENU')
  resetGame()
  const clean = structuredClone(game)
  togglePause()
  step(game, 1, 1)
  assert.equal(game.time, TIME_LIMIT)
  togglePause()
  assert.deepEqual(game, clean)

  for (const gate of GATES) {
    assert.equal(widthAt(gate - 150), TRACK_WIDTH)
    assert.ok(widthAt(gate) > TRACK_WIDTH)
  }
  for (const [left, right, name] of [
    [-1, -1, 'pangalengan'], [-1, 1, 'ciwidey'],
    [1, -1, 'ratu'], [1, 1, 'garut'],
  ]) {
    const region = left < 0 ? 'gunung' : 'pantai'
    const route = { region, spot: name }
    for (const z of GATES) {
      const before = { region: z === GATES[0] ? null : region, spot: null }
      assert.equal(getElevation(z, before), getElevation(z, route))
      assert.ok(Math.abs(slopeAt(z, before) - slopeAt(z, route)) < .001)
    }
    assert.ok(left * getElevation(1000, route) < 0)
    assert.ok(left * slopeAt(1500, route) < 0)
    assert.equal(slopeAt(FINISH, route), 0)
    for (const nitro of [false, true]) {
      resetGame()
      assert.deepEqual(game, clean)
      let steps = 0
      while (game.phase === 'PLAYING' && steps++ < 9000) {
        if (nitro && game.speed >= 29) gaspol()
        const old = game.distance
        step(game, old < 920 ? left : right, 1 / 120)
        assert.ok(game.altitude >= 0 && game.nitro <= 100 && game.nitro >= 0)
        if (old < 550) assert.equal(game.region, game.distance < 550 ? null : region)
        if (old < 1150) assert.equal(game.spot, game.distance < 1150 ? null : name)
      }
      assert.equal(game.phase, 'GAMEOVER')
      assert.ok(game.won && game.time > 0)
      assert.equal(game.spot, name)
      assert.equal(game.jumps, 3)
      assert.equal(game.landings, 3)
      console.log(name, nitro ? 'Nitro' : 'Normal', (TIME_LIMIT-game.time).toFixed(2), 's')
    }
  }
  assert.equal(badge(), 'Spot Terkumpul: 4/4')
  for (const [i, z] of RAMPS.entries()) {
    resetGame()
    Object.assign(game, { distance: z - .1, speed: 30, jumps: i, nitro: 11, x: -5 })
    step(game, 0, .02)
    assert.ok(game.airborne && game.vy > 0)
    for (let j = 0; j < 160; j++) step(game, 0, .01)
    assert.ok(!game.airborne && game.landings === 1)
    assert.equal(game.nitro, 26)
  }
  resetGame()
  for (let i = 0; i < 9000 && game.phase === 'PLAYING'; i++) step(game, 0, 1 / 120)
  assert.equal(game.region, 'pantai')
  assert.equal(game.spot, 'garut')
  assert.equal(game.phase, 'GAMEOVER')
  assert.ok(!game.won && game.time === 0)
  resetGame()
  assert.deepEqual(game, clean)
  console.log('PASS: gates, slopes, ramps, collection, win/loss, reset')
} finally {
  await server.close()
}
