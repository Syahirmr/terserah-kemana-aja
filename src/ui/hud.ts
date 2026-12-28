import { BOOST_COST, FINISH, TIME_LIMIT } from '../config/constants'
import { gaspol, type GameState } from '../state/gameState'

const chevrons = '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M1 2h8l8 10-8 10H1l8-10zm14 0h8l8 10-8 10h-8l8-10z"/></svg>'
const bolt = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M13 0h10l-9 11h7L5 28l4-13H2z"/></svg>'
const distance = new Intl.NumberFormat('id-ID').format(FINISH)

export function createHud(root: HTMLElement, start: () => void, pause: () => void) {
  root.innerHTML = `
    <section id="menu">
      <div class="brand">
        <h1><span>VARIO</span><span>RUSH</span></h1>
        <div class="ribbon">NGEJAR SUNSET</div>
      </div>
      <div class="actions">
        <p class="goal">${distance} M <i></i> ${TIME_LIMIT} DETIK</p>
        <button class="primary" id="start">MULAI ${chevrons}</button>
        <p class="hint touch">Geser untuk belok · Ketuk GASPOL untuk Nitro</p>
        <p class="hint keyboard">A / D Belok · Spasi Nitro · P Jeda · R Ulang</p>
      </div>
    </section>
    <section id="race" hidden>
      <div class="top">
        <div class="stat"><small>POSISI</small><b id="rank"></b><em>/6</em></div>
        <div class="stat clock"><small>WAKTU</small><b id="time"></b></div>
        <button id="pause" aria-label="Jeda"><span></span><span></span></button>
      </div>
      <div class="track"><div id="progress"></div><i></i></div>
      <div id="remaining"></div>
      <div id="reaction" role="status" hidden></div>
      <div class="dash">
        <div class="gauge">
          <div><strong id="speed"></strong> <small>KM/J</small></div>
          <div class="nitroLabel">${bolt} NITRO <b id="amount"></b></div>
          <div class="meter"><div id="nitro"></div></div>
        </div>
        <button id="gas">${bolt} GASPOL</button>
      </div>
    </section>
    <section id="dialog" hidden>
      <div class="card">
        <div class="checker"></div>
        <h2 id="title"></h2>
        <p id="result"></p>
        <button id="resume" class="primary">LANJUT ${chevrons}</button>
        <button id="again" class="primary">MAIN LAGI ${chevrons}</button>
      </div>
    </section>`
  const get = (id: string) => root.querySelector<HTMLElement>('#' + id)!
  const gas = get('gas') as HTMLButtonElement
  get('start').onclick = get('again').onclick = start
  get('pause').onclick = get('resume').onclick = pause
  gas.onclick = gaspol
  const rank = get('rank'), time = get('time'), remaining = get('remaining')
  const speed = get('speed'), amount = get('amount'), nitro = get('nitro')
  const progress = get('progress'), reaction = get('reaction')
  let previous = ''
  function label(element: HTMLElement, value: string) {
    if (element.textContent !== value) element.textContent = value
  }
  return function update(s: GameState) {
    if (previous !== s.phase) {
      previous = s.phase
      const paused = s.phase === 'PAUSED'
      const over = s.phase === 'GAMEOVER'
      get('menu').hidden = s.phase !== 'MENU'
      get('race').hidden = s.phase !== 'PLAYING'
      get('dialog').hidden = !(paused || over)
      get('resume').hidden = !paused
      get('again').hidden = !over
      get('title').textContent = paused ? 'JEDA' : s.won ? 'MENANG!' : 'KALAH!'
      get('result').textContent = paused ? 'Balapan dijeda' :
        `${s.won ? 'Sampai sebelum senja' : 'Waktu habis'} · Posisi ${s.rank}/6`
      if (paused || over) get(paused ? 'resume' : 'again').focus({ preventScroll: true })
    }
    if (s.phase !== 'PLAYING') return
    const seconds = Math.ceil(s.time)
    label(time, '0' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'))
    time.classList.toggle('urgent', seconds <= 10)
    label(rank, String(s.rank))
    label(speed, String(Math.round(s.speed * 3.6)))
    label(remaining, Math.ceil(FINISH - s.distance) + ' M')
    progress.style.transform = 'scaleX(' + s.distance / FINISH + ')'
    label(amount, Math.floor(s.nitro) + '%')
    nitro.style.transform = 'scaleX(' + s.nitro / 100 + ')'
    gas.disabled = s.nitro < BOOST_COST || s.boost > 0
    gas.classList.toggle('active', s.boost > 0)
    reaction.hidden = s.reactionTime <= 0
    reaction.classList.toggle('panic', s.reaction.startsWith('PELAN'))
    label(reaction, s.reaction)
  }
}
