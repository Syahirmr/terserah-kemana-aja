// Panjang dalam meter, waktu dalam detik, kecepatan dalam m/s.
export const MAX_DT = 0.05
export const FINISH = 1920
export const TIME_LIMIT = 72
export const TRACK_WIDTH = 12
export const CRUISE = 30
export const BOOST_SPEED = 44
export const BOOST_SECONDS = 2.5
export const BOOST_COST = 40
export const NEAR_GAP = 0.85
export const BIKE = { width: 1, length: 2.2 }
export const VEHICLES = [
  { kind:'matic', width:.94, length:2, height:2.1, color:0xf865a0, start:25, speed:23, x:-3.6 },
  { kind:'truck', width:2.28, length:5.6, height:3, color:0xffb321, start:13, speed:24, x:3.5 },
  { kind:'bus', width:2.35, length:6.6, height:3, color:0xf45743, start:73, speed:28.6, x:0 },
  { kind:'bakso', width:1.4, length:2.7, height:2.3, color:0xffcd24, start:159, speed:15, x:-3.8 },
  { kind:'pickup', width:1.95, length:4.4, height:2.35, color:0x68b84b, start:47, speed:26.6, x:3.6 },
  { kind:'angkot', width:1.85, length:3.9, height:2.15, color:0x288ce7, start:92, speed:27.4, x:-4.7 },
] as const
export const QUOTES = ['KUTUNGGU JANDAMU', 'JANGAN DEKET2 BELUM MANDI', 'GASPOL REZEKI LANCAR']
export const ROCK = { width: 1.55, length: 1.55 }
export const ROCKS = [
  [-3.9, 105], [0, 197], [3.8, 264], [-2.4, 389],
  [0, 684], [2.6, 751], [-3.5, 906], [-0.6, 961],
  [0, 1280], [3.9, 1325], [0, 1370], [-4, 1405],
  [3, 1610], [-3.8, 1685], [-0.5, 1800],
] as const

// Koordinat simulasi relatif terhadap garis tengah lintasan.
export function roadCenter(s: number) {
  s = Math.min(FINISH, s)
  return 8 * Math.sin(s / 57) + 3 * Math.sin(s / 34)
}
