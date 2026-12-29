import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Uji deterministik dengan modul game sebenarnya, tanpa membuka port HTTP.
const server = await createServer({ server: { middlewareMode: true, hmr: false } })
try {
  const { game, resetGame, gaspol, togglePause } = await server.ssrLoadModule('/src/state/gameState.ts')
  const { step } = await server.ssrLoadModule('/src/physics/arcadePhysics.ts')
  const { badge } = await server.ssrLoadModule('/src/state/collection.ts')
  const { getElevation, slopeAt, widthAt, GATES, RAMPS } = await server.ssrLoadModule('/src/config/routes.ts')
  const { FINISH, TIME_LIMIT, TRACK_WIDTH, ROCKS, VEHICLES, QUOTES } = await server.ssrLoadModule('/src/config/constants.ts')
  const { ribbon, forkSlope, SPLIT, RETURN } = await server.ssrLoadModule('/src/config/forks.ts')
  const { story } = await server.ssrLoadModule('/src/physics/story.ts')
  const reset = () => resetGame(()=>.42)
  assert.equal(game.phase, 'MENU')
  reset()
  const clean = structuredClone(game)
  togglePause()
  step(game, 1, 1)
  assert.equal(game.time, TIME_LIMIT)
  togglePause()
  assert.deepEqual(game, clean)

  for (const gate of GATES) {
    assert.equal(widthAt(gate - 150), TRACK_WIDTH)
    assert.ok(widthAt(gate) > TRACK_WIDTH)
    for (const side of [-1,1]) {
      assert.equal(forkSlope(gate-SPLIT,[side,side],8),forkSlope(gate-SPLIT,[0,0],8))
      for(let z=gate-SPLIT+1;z<gate+RETURN;z++) {
        const a=ribbon(z,gate,side,side), b=ribbon(z,gate,-side,side)
        assert.ok(Math.abs(a.center-b.center)>a.half+b.half)
      }
      assert.equal(Math.abs(ribbon(gate+RETURN,gate,side,side).center),0)
      reset()
      Object.assign(game,{distance:gate-SPLIT-.06,x:.2*side,speed:30})
      step(game,0,1/120)
      assert.equal(game.choices[GATES.indexOf(gate)],side)
      assert.ok(game.bounce>0 && side*game.lateralSpeed>0 && game.reaction.includes('AWAS'))
    }
  }
  assert.equal(VEHICLES.length,6)
  assert.equal(new Set(VEHICLES.map(v=>v.kind)).size,6)
  assert.ok(QUOTES.includes(clean.quote))
  for(const z of RAMPS)assert.ok(!ROCKS.some(([,d])=>d>=z && d<=z+70))
  reset()
  const matic=game.rivals[0]
  for(let i=0;i<900 && !matic.maneuver;i++)step(game,0,1/120)
  assert.ok(matic.signal>1 && matic.distance-game.distance>=35 && matic.distance-game.distance<=55)
  for(let i=0;i<120;i++)step(game,0,1/120)
  assert.equal(matic.x,VEHICLES[0].x)
  for(let i=0;i<90;i++)step(game,0,1/120)
  assert.ok(matic.signal===0 && matic.x>VEHICLES[0].x)
  resetGame(()=>.95)
  assert.notDeepEqual(clean.rampX,game.rampX)
  reset()
  for(const [distance,region,spot,line] of [
    [127,null,null,'Terserah'],
    [596,'gunung',null,'jaket'],
    [596,'pantai',null,'kacamata'],
    [FINISH-300,'pantai','garut','300 meter'],
  ]){
    Object.assign(game,{distance,region,spot,reactionTime:0})
    story(game,distance-.1)
    assert.ok(game.reaction.includes(line))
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
    for (const nitro of [false,true]) {
      reset()
      assert.deepEqual(game, clean)
      let steps = 0
      while (game.phase === 'PLAYING' && steps++ < 9000) {
        if (nitro && game.speed >= 29) gaspol()
        const old = game.distance
        step(game, old < 920 ? left : right, 1 / 120)
        assert.ok(game.rank>=1 && game.rank<=6)
        if(RAMPS.some(z=>game.distance>=z && game.distance<=z+70))
          assert.equal(game.shake,0)
        assert.ok(game.altitude >= 0 && game.nitro <= 100 && game.nitro >= 0)
        if (old < 550) assert.equal(game.region, game.distance < 550 ? null : region)
        if (old < 1150) assert.equal(game.spot, game.distance < 1150 ? null : name)
      }
      assert.equal(game.phase, 'GAMEOVER')
      assert.ok(game.won && game.time > 0)
      assert.equal(game.spot, name)
      assert.equal(game.landings,game.jumps)
      assert.ok(game.jumps<3)
      console.log(name, nitro ? 'Nitro' : 'Normal', (TIME_LIMIT-game.time).toFixed(2), 's')
    }
  }
  assert.equal(badge(), 'Spot Terkumpul: 4/4')
  for (const [i, z] of RAMPS.entries()) {
    reset()
    Object.assign(game, { distance: z - .1, speed: 30, nitro: 11, x: game.rampX[i] })
    step(game, 0, .02)
    assert.ok(game.airborne && game.vy > 0)
    for (let j = 0; j < 160; j++) step(game, 0, .01)
    assert.ok(!game.airborne && game.landings === 1)
    assert.equal(game.nitro, 26)
    reset()
    Object.assign(game,{distance:z-.1,speed:30,x:game.rampX[i]===0?3.8:0})
    step(game,0,.02)
    assert.ok(!game.airborne && game.jumps===0)
  }
  reset()
  for (let i = 0; i < 9000 && game.phase === 'PLAYING'; i++)
    step(game, Math.max(-1, Math.min(1,(-1-game.x)*2)), 1/120)
  assert.equal(game.phase, 'GAMEOVER')
  assert.ok(!game.won && game.time === 0)
  reset()
  assert.deepEqual(game, clean)
  console.log('PASS: split, median, traffic, slopes, ramps, collection, win/loss, reset')
} finally {
  await server.close()
}
