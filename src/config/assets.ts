export const files={
  sunset:'env/sunset.hdr',
  color:'textures/asphalt/color.jpg',normal:'textures/asphalt/normal.jpg',roughness:'textures/asphalt/roughness.jpg',
  vario:'models/vario.glb',truck:'models/truck.glb',bus:'models/bus.glb',
  angkot:'models/angkot.glb',palm:'models/palm.glb',pine:'models/pine.glb',
} as const
export const modelIds=['vario','truck','bus','angkot','palm','pine'] as const
export type ModelId=typeof modelIds[number]
