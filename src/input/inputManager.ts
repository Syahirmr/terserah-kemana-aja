import { game, gaspol } from '../state/gameState'

export function createInput(canvas: HTMLCanvasElement, pause: () => void, restart: () => void) {
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const keys = new Set<string>()
  let finger: number | null = null
  let origin = 0
  let steer = 0

  function clear() {
    keys.clear()
    if (finger !== null && canvas.hasPointerCapture(finger)) canvas.releasePointerCapture(finger)
    finger = null
    steer = 0
  }

  canvas.addEventListener('pointerdown', e => {
    if (game.phase !== 'PLAYING' || finger !== null || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    finger = e.pointerId
    origin = e.clientX
    const bounds = canvas.getBoundingClientRect()
    const side = (origin - bounds.left) / bounds.width - 0.5
    steer = Math.abs(side) < 0.09 ? 0 : Math.sign(side)
  }, options)

  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== finger) return
    const delta = e.clientX - origin
    if (Math.abs(delta) > 6) {
      steer = Math.sign(delta) * Math.min(1, Math.abs(delta) / 38)
      origin = e.clientX - steer * 38
    }
  }, options)

  function release(e: PointerEvent) {
    if (e.pointerId === finger) {
      finger = null
      steer = 0
    }
  }
  canvas.addEventListener('pointerup', release, options)
  canvas.addEventListener('pointercancel', release, options)
  canvas.addEventListener('lostpointercapture', release, options)

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'KeyP' && !e.repeat) pause()
    if (e.code === 'KeyR' && !e.repeat && game.phase !== 'MENU') restart()
    if (game.phase !== 'PLAYING') return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) gaspol()
    }
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
      e.preventDefault()
      keys.add(e.code)
    }
  }, options)
  window.addEventListener('keyup', e => keys.delete(e.code), options)

  return {
    direction() {
      const right = keys.has('ArrowRight') || keys.has('KeyD')
      const left = keys.has('ArrowLeft') || keys.has('KeyA')
      return finger === null ? Number(right) - Number(left) : steer
    },
    clear,
    dispose() {
      clear()
      controller.abort()
    },
  }
}
