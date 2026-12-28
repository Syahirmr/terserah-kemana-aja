import './style.css'
import { MAX_DT } from './config/constants'
import { createInput } from './input/inputManager'
import { step } from './physics/arcadePhysics'
import { createRenderer } from './renderer/sceneRenderer'
import { game, resetGame, togglePause } from './state/gameState'
import { createHud } from './ui/hud'

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = '<canvas aria-label="Lintasan Vario Rush"></canvas><div id="hud"></div>'
const canvas = app.querySelector('canvas')!
const renderer = createRenderer(canvas)
const input = createInput(canvas, pause, start)
const hud = createHud(document.getElementById('hud')!, start, pause)
const events = new AbortController()
const options = { signal: events.signal }
let lastFrame = 0
let request = 0

function refresh() {
  hud(game)
  renderer.draw(game)
}

function start() {
  input.clear()
  resetGame()
  lastFrame = 0
  refresh()
}

function pause() {
  if (game.phase !== 'PLAYING' && game.phase !== 'PAUSED') return
  input.clear()
  togglePause()
  lastFrame = 0
  refresh()
}

function suspend() {
  input.clear()
  if (game.phase === 'PLAYING') pause()
}
window.addEventListener('blur', suspend, options)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
}, options)
window.addEventListener('resize', () => {
  renderer.resize()
  refresh()
}, options)

function frame(now: number) {
  if (game.phase === 'PLAYING') {
    const rawDt = lastFrame ? (now - lastFrame) / 1000 : 0
    let dt = Math.min(rawDt, MAX_DT)
    // Substep pendek agar benturan tetap terdeteksi saat frame terlambat.
    while (dt > 0) {
      const slice = Math.min(dt, 1 / 120)
      step(game, input.direction(), slice)
      dt -= slice
    }
    refresh()
  }
  lastFrame = now
  request = requestAnimationFrame(frame)
}

refresh()
request = requestAnimationFrame(frame)

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(request)
    events.abort()
    input.dispose()
    renderer.dispose()
    app.replaceChildren()
  })
}
