export type Quality = 'HIGH' | 'LOW'
const key='vario-rush.settings.v1'
export const settings:{quality:Quality, muted:boolean}={quality:'LOW',muted:false}
try {
  const saved=JSON.parse(localStorage.getItem(key)??'null')
  if(saved?.quality==='HIGH')settings.quality='HIGH'
  settings.muted=saved?.muted===true
} catch { /* Gunakan nilai awal jika penyimpanan tidak tersedia. */ }

export function toggleSetting(name:'quality'|'muted') {
  if(name==='quality')settings.quality=settings.quality==='HIGH'?'LOW':'HIGH'
  else settings.muted=!settings.muted
  save()
}

export function fallbackLow() {
  settings.quality='LOW'
  save()
}

function save(){
  try {localStorage.setItem(key,JSON.stringify(settings))}catch{ /* Tetap aktif selama sesi. */ }
}
