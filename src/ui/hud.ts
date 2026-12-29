import { BOOST_COST, FINISH, TIME_LIMIT } from '../config/constants'
import { gaspol, type GameState } from '../state/gameState'
import { GATES, options, routeName, spots } from '../config/routes'
import { SPLIT } from '../config/forks'
import { badge } from '../state/collection'
import { settings, toggleSetting } from '../state/settings'

const chevrons = '<svg viewBox="0 0 32 24" aria-hidden="true"><path d="M1 2h8l8 10-8 10H1l8-10zm14 0h8l8 10-8 10h-8l8-10z"/></svg>'
const bolt = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M13 0h10l-9 11h7L5 28l4-13H2z"/></svg>'
const distance = new Intl.NumberFormat('id-ID').format(FINISH)

const speaker='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path class="waves" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="silent" d="m16 9 6 6m0-6-6 6"/></g></svg>'
const controls='<div class="settings"><button class="quality"></button><button class="sound">'+speaker+'<span></span></button></div>'

export function createHud(root: HTMLElement, start: () => void, pause: () => void, menu: () => void, changed:()=>void) {
  root.innerHTML = `
    <section id="menu">
      ${controls}
      <div class="brand">
        <h1><span>TERSERAH</span> <span>KAMU AJA</span></h1>
        <div class="ribbon">BALAPAN NENTUIN TUJUAN</div>
      </div>
      <div class="actions">
        <p id="collection" class="badge"></p>
        <p class="goal">${distance} M <i></i> ${TIME_LIMIT} DETIK</p>
        <button class="primary" id="start">MULAI ${chevrons}</button>
        <p class="hint touch">Geser untuk belok · Ketuk GASPOL untuk Nitro</p>
        <p class="hint keyboard">A / D Belok · Spasi Nitro · P Jeda · R Ulang</p>
      </div>
    </section>
    <section id="race" hidden>
      <div class="top">
        <div class="stat"><small>POSISI</small><b id="rank"></b><em id="racers"></em></div>
        <div class="stat clock"><small>WAKTU</small><b id="time"></b></div>
        <div class="quick"><button class="sound" id="mute">${speaker}</button>
        <button id="pause" aria-label="Jeda"><span></span><span></span></button></div>
      </div>
      <div class="track"><div id="progress"></div><i></i></div>
      <div id="remaining"></div>
      <div class="notices">
        <div id="fork" hidden><div id="left"></div><div id="right"></div></div>
        <div id="toast" role="status" hidden></div>
        <div id="reaction" role="status" hidden></div>
      </div>
      <div class="dash">
        <div class="gauge">
          <div><strong id="speed"></strong> <small>KM/J</small></div>
          <div class="nitroLabel">${bolt} NITRO <b id="amount"></b></div>
          <div class="meter"><div id="nitro"></div></div>
        </div>
        <button id="gas">${bolt} GASPOL</button>
      </div>
    </section>
    <section id="postcard" hidden>
      <div class="photo"><span>MENANG!</span></div>
      <div class="caption">
        <strong id="destination"></strong>
        <h2 id="place"></h2>
        <p id="stats"></p>
        <p id="quote"></p>
        <b id="saved" class="badge"></b>
      </div>
      <div class="postActions">
        <button id="replay" class="primary">MAIN LAGI ${chevrons}</button>
        <button class="home">MENU</button>
      </div>
    </section>
    <section id="dialog" hidden>
      <div class="card">
        <div class="checker"></div>
        <h2 id="title"></h2>
        <p id="result"></p>
        ${controls}
        <button id="resume" class="primary">LANJUT ${chevrons}</button>
        <button id="again" class="primary">MAIN LAGI ${chevrons}</button>
        <button class="home">MENU</button>
      </div>
    </section>`
  const get = (id: string) => root.querySelector<HTMLElement>('#' + id)!
  const gas = get('gas') as HTMLButtonElement
  const quality=root.querySelectorAll<HTMLButtonElement>('.quality')
  const sound=root.querySelectorAll<HTMLButtonElement>('.sound')
  let displayedQuality=''
  function sync() {
    displayedQuality=settings.quality
    quality.forEach(b=>b.textContent='Grafis: '+settings.quality)
    sound.forEach(b=>{
      b.classList.toggle('muted',settings.muted)
      const text=settings.muted?'Unmute':'Mute'
      b.setAttribute('aria-label',text)
      const caption=b.querySelector('span')
      if(caption)caption.textContent=text
    })
  }
  for(const button of [...quality,...sound])button.onclick=()=>{
    toggleSetting(button.classList.contains('quality')?'quality':'muted')
    sync()
    changed()
  }
  sync()
  get('start').onclick = get('again').onclick = get('replay').onclick = start
  root.querySelectorAll<HTMLButtonElement>('.home').forEach(btn=>btn.onclick=menu)
  get('pause').onclick = get('resume').onclick = pause
  gas.onclick = gaspol
  const rank = get('rank'), racers=get('racers'), time = get('time'), remaining = get('remaining')
  const speed = get('speed'), amount = get('amount'), nitro = get('nitro')
  const progress = get('progress'), reaction = get('reaction')
  const fork=get('fork'), left=get('left'), right=get('right'), toast=get('toast')
  let previous = ''
  function label(element: HTMLElement, value: string) {
    if (element.textContent !== value) element.textContent = value
  }
  return function update(s: GameState) {
    if(displayedQuality!==settings.quality)sync()
    if (previous !== s.phase) {
      previous = s.phase
      const paused = s.phase === 'PAUSED'
      const over = s.phase === 'GAMEOVER'
      const victory = over && s.won && s.spot
      get('collection').textContent = badge()
      get('postcard').hidden = !victory
      if (victory) {
        const dest = spots[victory]
        get('destination').textContent = dest.name
        get('place').textContent = dest.place
        get('stats').textContent = (TIME_LIMIT-s.time).toFixed(2) + ' detik · Posisi ' + s.rank + '/' + s.racers
        get('quote').textContent = 'Bebe: “' + dest.quote + '”'
        get('saved').textContent = badge()
      }
      get('menu').hidden = s.phase !== 'MENU'
      get('race').hidden = s.phase !== 'PLAYING'
      get('dialog').hidden = !!victory || !(paused || over)
      get('dialog').querySelector<HTMLElement>('.settings')!.hidden=!paused
      get('resume').hidden = !paused
      get('again').hidden = !over
      get('title').textContent = paused ? 'JEDA' : 'KALAH!'
      get('result').textContent = paused ? 'Balapan dijeda' :
        `Waktu habis · Posisi ${s.rank}/${s.racers}`
      if (paused || over) get(paused ? 'resume' : victory ? 'replay' : 'again').focus({ preventScroll: true })
    }
    if (s.phase !== 'PLAYING') return
    const index = s.region ? 1 : 0
    fork.hidden = !!s.choices[index] || s.distance < GATES[index]-SPLIT-70
    if (!fork.hidden) {
      const [a,b]=options[s.region ?? 'start']
      label(left,'← '+routeName(a)+(s.region?'':' (nanjak)'))
      label(right,routeName(b)+(s.region?'':' (mudun)')+' →')
      const side=s.x<0?-1:1
      left.classList.toggle('selected',side<0)
      right.classList.toggle('selected',side>0)
    }
    toast.hidden=s.toastTime<=0
    label(toast,s.toast)
    const seconds = Math.ceil(s.time)
    label(time, '0' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'))
    time.classList.toggle('urgent', seconds <= 10)
    label(rank, String(s.rank))
    label(racers, '/'+s.racers)
    label(speed, String(Math.round(s.speed * 3.6)))
    label(remaining, Math.ceil(FINISH - s.distance) + ' M')
    progress.style.transform = 'scaleX(' + s.distance / FINISH + ')'
    label(amount, Math.floor(s.nitro) + '%')
    nitro.style.transform = 'scaleX(' + s.nitro / 100 + ')'
    gas.disabled = s.nitro < BOOST_COST || s.boost > 0
    gas.classList.toggle('active', s.boost > 0)
    reaction.hidden = s.reactionTime <= 0
    reaction.classList.toggle('panic', s.reaction.includes('AWAS') || s.reaction.startsWith('PELAN'))
    label(reaction, s.reaction)
  }
}
