import * as T from 'three'

// Cetakan CPU dipakai bersama. Satu bagian kaku digabung menjadi satu draw call.
const panel=new T.Shape()
panel.moveTo(-.42,-.42)
panel.lineTo(.42,-.42).lineTo(.42,.42).lineTo(-.42,.42).closePath()
const rock=new T.IcosahedronGeometry(.5,1)
const points=rock.attributes.position
for(let i=0;i<points.count;i++){
  const x=points.getX(i), y=points.getY(i), z=points.getZ(i)
  const r=1+.16*Math.sin(14*x+7*y)*Math.cos(17*z-3*y)
  points.setXYZ(i,x*r+.16*y,y*r,z*r)
}
rock.computeVertexNormals()
const forms = {
  box: new T.BoxGeometry(),
  panel:new T.ExtrudeGeometry(panel,{depth:.84,bevelThickness:.08,bevelSize:.08,bevelSegments:2}).center(),
  tyre:new T.LatheGeometry([[.33,-.44],[.42,-.5],[.48,-.36],[.5,-.16],[.5,.16],[.48,.36],
    [.42,.5],[.33,.44],[.33,-.44]].map(([x,y])=>new T.Vector2(x,y)),24),
  rock,
  ball: new T.DodecahedronGeometry(0.52),
  round: new T.SphereGeometry(0.5, 18, 12),
  tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.05, 0.5, 1, 8),
}
export class Parts {
  private smooth:boolean
  constructor(smooth=false){this.smooth=smooth}
  private points: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private surfaces: number[] = []
  private next: 'warm'|'water'|null=null
  mark(surface:'warm'|'water'){this.next=surface;return this}
  add(color: number, x: number, y: number, z: number, w: number, h: number, d: number,
    form: keyof typeof forms | T.BufferGeometry = 'box', rx = 0, ry = 0, rz = 0) {
    const geometry = typeof form!=='string'?form:this.smooth && form==='box'?forms.panel:forms[form]
    const positions = geometry.attributes.position, index = geometry.index
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    const v = new T.Vector3(), tint = new T.Color(color)
    const normalMatrix=new T.Matrix3().getNormalMatrix(matrix)
    for (let i = 0; i < (index?.count ?? positions.count); i++) {
      v.fromBufferAttribute(positions, index ? index.getX(i) : i).applyMatrix4(matrix)
      this.points.push(v.x, v.y, v.z)
      v.fromBufferAttribute(geometry.attributes.normal,index?index.getX(i):i).applyNormalMatrix(normalMatrix)
      this.normals.push(v.x,v.y,v.z)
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
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({vertexColors:true}))
    parent?.add(mesh)
    return mesh
  }
}
