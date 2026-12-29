import { FINISH } from '../config/constants'
import { GATES, routeName } from '../config/routes'
import { SPLIT } from '../config/forks'
import type { GameState } from '../state/gameState'

type Cue = [number, (s: GameState) => string]
const acts: Cue[][] = [
  [
    [12, ()=>'Mau ke mana, Beb?'],
    [127, ()=>'Terserah kamu aja...'],
    [218, ()=>'Tapi kalau salah, muter ya!'],
    [GATES[0]-SPLIT-98, ()=>'Gunung atau pantai, nih?'],
  ],
  [
    [596, s=>s.region==='gunung' ? 'Dingin, nih. Pinjam jaket!' : 'Aku udah bawa kacamata!'],
    [723, s=>s.region==='gunung' ? 'Tanjakan lagi? Aku turun?' : 'Turunannya bikin merinding!'],
    [GATES[1]-SPLIT-85, s=>s.region==='gunung' ? 'Mau ngeteh atau ke kawah?' : 'Cari dermaga atau kelapa?'],
  ],
  [
    [1202, s=>'Jadi ke '+routeName(s.spot!)+'!'],
    [1440, ()=>'Tuh, langitnya mulai jingga!'],
    [FINISH-300, ()=>'300 meter lagi, gaspol!'],
    [FINISH-102, ()=>'Kita masih keburu, Beb!'],
  ],
]

// Reaksi tabrakan/lompatan lebih dulu. Simpan satu kalimat terbaru bila slot sibuk.
export function story(s:GameState,before:number) {
  const act=s.spot ? 2 : s.region ? 1 : 0
  for(const [at,line] of acts[act]) {
    if(before < at && s.distance>=at) s.pendingLine=line(s)
  }
  if(s.reactionTime===0 && s.pendingLine) {
    s.reaction=s.pendingLine
    s.pendingLine=''
    s.reactionTime=1.9
  }
}
