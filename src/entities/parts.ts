import * as T from 'three'

// Cetakan CPU dipakai bersama. Satu bagian kaku digabung menjadi satu draw call.
const forms = {
  box: new T.BoxGeometry(),
  ball: new T.DodecahedronGeometry(0.52),
  round: new T.SphereGeometry(0.5, 12, 8),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.05, 0.5, 1, 8),
}
export class Parts {
  private points: number[] = []
  private colors: number[] = []
  private surfaces: number[] = []
  private next: 'warm'|'water'|null=null
  mark(surface:'warm'|'water'){this.next=surface;return this}
  add(color: number, x: number, y: number, z: number, w: number, h: number, d: number,
    form: keyof typeof forms = 'box', rx = 0, ry = 0, rz = 0) {
    const geometry = forms[form]
    const positions = geometry.attributes.position, index = geometry.index
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    const v = new T.Vector3(), tint = new T.Color(color)
    for (let i = 0; i < (index?.count ?? positions.count); i++) {
      v.fromBufferAttribute(positions, index ? index.getX(i) : i).applyMatrix4(matrix)
      this.points.push(v.x, v.y, v.z)
      this.colors.push(tint.r,tint.g,tint.b)
      this.surfaces.push(Number(this.next==='warm'),Number(this.next==='water'))
    }
    this.next=null
    return this
  }

  mesh(parent?: T.Object3D) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('surface', new T.Float32BufferAttribute(this.surfaces, 2))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors:true}))
    parent?.add(mesh)
    return mesh
  }
}
