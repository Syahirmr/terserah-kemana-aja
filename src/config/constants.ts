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
  { width: 0.88, length: 2, height: 1.95, color: 0x24c9ae },
  { width: 1.85, length: 3.9, height: 2.15, color: 0x52ad4b },
  { width: 1.95, length: 4.4, height: 1.95, color: 0x458be7 },
  { width: 2.35, length: 6.6, height: 3, color: 0xf45743 },
  { width: 2.28, length: 5.6, height: 3, color: 0xffb321 },
]
export const ROCK = { width: 1.55, length: 1.55 }
export const ROCKS = [
  [-3.9, 105], [0, 197], [3.8, 285], [-2.4, 386], [0.6, 457],
  [4.4, 546], [-4.4, 610], [0, 684], [2.6, 763], [-3.5, 862],
  [-0.6, 961], [4.2, 1030], [-2.7, 1130], [0, 1248], [3.9, 1325], [0, 1370],
  [-4, 1405], [0.5, 1550], [3, 1610], [-3.8, 1685], [-0.5, 1800],
] as const

// Koordinat simulasi relatif terhadap garis tengah lintasan.
export function roadCenter(s: number) {
  s = Math.min(FINISH, s)
  return 8 * Math.sin(s / 57) + 3 * Math.sin(s / 34)
}
