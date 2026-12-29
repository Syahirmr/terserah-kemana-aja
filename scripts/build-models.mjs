// Node >=22.18. The models are generated from the same profiles as the offline fallback.
import { writeFile, mkdir } from 'node:fs/promises'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshStandardMaterial } from 'three'
import { scooter, coach } from '../src/entities/bodywork.ts'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend()
  }
}
const directory=new URL('../public/models/',import.meta.url)
await mkdir(directory,{recursive:true})
for(const [id,make] of Object.entries({vario:scooter,bus:coach})){
  const model=make(true)
  model.traverse(mesh=>{
    if(!mesh.isMesh)return
    mesh.geometry.deleteAttribute('surface')
    mesh.geometry=mergeVertices(mesh.geometry)
    mesh.material=new MeshStandardMaterial({vertexColors:true})
  })
  const bytes=await new GLTFExporter().parseAsync(model,{binary:true})
  if(bytes.byteLength>=2_000_000)throw Error(id+' exceeds mobile budget')
  const file=new URL(id+'.glb',directory)
  try{
    await writeFile(file,new Uint8Array(bytes),{flag:process.argv.includes('--replace')?'w':'wx'})
    console.log(id,bytes.byteLength)
  }catch(err){if(err.code!=='EEXIST')throw err}
}
