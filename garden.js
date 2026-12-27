import * as T from './assets/three.js'

const canvas = document.querySelector('canvas')
const card = document.querySelector('.garden')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setSize(770,898,false)
const scene = new T.Scene()
const camera = new T.OrthographicCamera(0,308,359,0,1,1000)
camera.position.z = 500
const sun = new T.DirectionalLight(0xffeeee,2.2)
sun.position.set(-180,240,300)
scene.add(sun,new T.HemisphereLight(0xffefff,0xa18aff,1.6))
const material = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.39})
const stems = []

// Build each blade as a curved surface with a raised central vein.
function blade(length,width,bend,base,tip) {
  const points=[],colors=[],faces=[]
  const start=new T.Color(base), end=new T.Color(tip)
  for(let i=0;i<=24;i++){
    const t=i/24, arc=Math.sin(Math.PI*t)
    for(let j=0;j<=8;j++){
      const u=j/4-1
      points.push(bend*t*t + width*u*arc**.8, length*t, 8*arc+6*t-width*.58*Math.abs(u)*arc)
      colors.push(...start.clone().lerp(end,t).multiplyScalar(j===4?1.25:1).toArray())
      const k=i*9+j
      if(i && j) faces.push(k-10,k-9,k,k-10,k,k-1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,material)
}

function sprig(x,y,angle,size,base,tip){
  const group=new T.Group()
  group.position.set(x,y,18)
  group.scale.setScalar(size)
  group.rotation.z=angle
  const stem=new T.Mesh(new T.CylinderGeometry(.35,1,105,10),new T.MeshStandardMaterial({color:base}))
  stem.position.y=52
  group.add(stem)
  for(let i=0;i<5;i++){
    for(const side of [-1,1]){
      const leaf=blade(58-i*5,8-i*.65,side*9,base,tip)
      leaf.position.y=15+i*18+side*3
      leaf.rotation.z=-side*(.96-i*.12)
      leaf.rotation.y=side*.32
      group.add(leaf)
    }
  }
  const apex=blade(36,5,3,base,tip)
  apex.position.y=99
  group.add(apex)
  scene.add(group)
  stems.push({group,angle,size})
}
sprig(15,-10,-.59,1.15,0x460066,0xfc35da)
sprig(218,212,-.47,.82,0x33066e,0x738cff)
sprig(144,43,-.32,1.08,0x8b145c,0xff6842)

const drifting = Array.from({length:14},(_,i)=>{
  const leaf=blade(26+i%4*6,6+i%3,6,0x610776,[0xff7543,0xed37da,0x778aff][i%3])
  scene.add(leaf)
  return leaf
})
let x=0,y=0,tx=0,ty=0
function track(e){
  tx=e.clientX/innerWidth*2-1
  ty=e.clientY/innerHeight*2-1
}
window.addEventListener('pointermove',track)
window.addEventListener('pointerdown',track)
document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0})
function draw(time){
  x=reduced.matches?0:x+(tx-x)*.07
  y=reduced.matches?0:y+(ty-y)*.07
  card.style.setProperty('--rx',-2*y+'deg')
  card.style.setProperty('--ry',3*x+'deg')
  sun.position.x=-180+x*330
  const progress = reduced.matches ? 0 : T.MathUtils.clamp(scrollY/innerHeight,0,4)
  const phase = progress*Math.PI
  drifting.forEach((leaf,i)=>{
    const t=(progress*(.72+i%3*.22)+i*.618)%1
    leaf.visible=progress>0 && progress<4
    leaf.position.set(34+(i*71)%228+25*Math.sin(7*t+i),410-480*t,80+i*3)
    leaf.rotation.set(t*5+i,t*9+i,6*t+i)
    leaf.scale.setScalar(Math.min(1,progress*4,(4-progress)*4))
  })
  stems.forEach(({group,angle,size},i)=>{
    const pulse=Math.sin(phase)*Math.sin(phase+i*.65)
    group.scale.setScalar(size*(1+.24*pulse))
    group.children.slice(1).forEach((leaf,j)=>{
      leaf.rotation.x=.98*Math.sin(phase)*Math.sin(phase-j*.18+i)
    })
    const breeze=reduced.matches?0:Math.sin(time*.0013+i)*.045
    group.rotation.set(.22*y+breeze,.48*x+breeze,angle+breeze-.11*x+.35*pulse)
  })
  renderer.render(scene,camera)
}
function start(){
  renderer.setAnimationLoop(reduced.matches?null:draw)
  draw(0)
}
reduced.addEventListener('change',start)
start()
