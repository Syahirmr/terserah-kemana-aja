import './style.css'
import { MAX_DT } from './config/constants'
import { createInput } from './input/inputManager'
import { step } from './physics/arcadePhysics'
import { createRenderer } from './renderer/sceneRenderer'
import { game, resetGame, togglePause } from './state/gameState'
import { createHud } from './ui/hud'
import { createSoundEngine } from './audio/soundEngine'
import { loadAssets } from './assets/assetLoader'

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = '<canvas aria-label="Lintasan Terserah Kamu Aja"></canvas><div id="hud"></div>'
const canvas = app.querySelector('canvas')!
const loading=document.createElement('p')
loading.textContent='Menyiapkan lintasan…'
loading.setAttribute('role','status')
loading.style.cssText='position:absolute;inset:48% 0 auto;text-align:center;font-weight:700'
app.append(loading)
const assets=await loadAssets()
loading.remove()
const renderer = createRenderer(canvas, suspend, refresh, assets)
const input = createInput(canvas, pause, start)
const sound=createSoundEngine()
const hud = createHud(document.getElementById('hud')!, start, pause, menu, () => {
  sound.unlock()
  refresh()
})
const events = new AbortController()
const options = { signal: events.signal }
for(const name of ['pointerdown','keydown','click']) window.addEventListener(name,()=>{
  sound.unlock()
  sound.update(game)
},{...options,capture:true})
let lastFrame = 0
let request = 0

function refresh() {
  sound.update(game)
  renderer.draw(game)
  hud(game)
}

function start() {
  if(renderer.lost)return
  input.clear()
  sound.reset()
  resetGame()
  lastFrame = 0
  refresh()
}

function menu() {
  input.clear()
  sound.reset()
  resetGame()
  game.phase = 'MENU'
  lastFrame = 0
  refresh()
}

function pause() {
  if(renderer.lost && game.phase==='PAUSED')return
  if (game.phase !== 'PLAYING' && game.phase !== 'PAUSED') return
  input.clear()
  togglePause()
  lastFrame = 0
  refresh()
}

function suspend() {
  input.clear()
  if (game.phase === 'PLAYING') pause()
  else refresh()
}
window.addEventListener('blur', suspend, options)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
  sound.update(game)
}, options)
window.addEventListener('resize', () => {
  renderer.resize()
  refresh()
}, options)

function frame(now: number) {
  const rawDt = lastFrame ? (now - lastFrame) / 1000 : 0
  if (renderer.lost) {
    lastFrame=0
    request=requestAnimationFrame(frame)
    return
  }
  if (game.phase === 'PLAYING') {
    let dt = Math.min(rawDt, MAX_DT)
    // Substep pendek agar benturan tetap terdeteksi saat frame terlambat.
    while (dt > 0) {
      const slice = Math.min(dt, 1 / 120)
      step(game, input.direction(), slice)
      dt -= slice
    }
    refresh()
  } else if (game.won && !document.hidden) {
    game.victoryTime += Math.min(rawDt, MAX_DT)
    sound.update(game)
    renderer.draw(game)
  }
  lastFrame = now
  request = requestAnimationFrame(frame)
}

refresh()
request = requestAnimationFrame(frame)

function dispose() {
    cancelAnimationFrame(request)
    events.abort()
    input.dispose()
    sound.dispose()
    void renderer.dispose()
    app.replaceChildren()
}
window.addEventListener('pagehide', e=>{if(!e.persisted)dispose()}, options)
if (import.meta.hot) import.meta.hot.dispose(dispose)
