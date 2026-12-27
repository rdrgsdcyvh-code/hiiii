import * as T from './assets/three.js'

const canvas = document.querySelector('.garden canvas')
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
  if(reduced.matches || card.getBoundingClientRect().top<innerHeight)renderer.render(scene,camera)
}
function start(){
  renderer.setAnimationLoop(reduced.matches?null:draw)
  draw(0)
}
reduced.addEventListener('change',start)
start()

// Small sculpted wildlife models. Local +Z points toward the animal's nose.
const viewer=document.querySelector('#model')
const toggle=document.querySelector('#toggle')
const modal=document.querySelector('dialog')
let kind
const studio=new T.Scene()
const lens=new T.PerspectiveCamera(36,1,.1,100)
lens.position.set(0,.45,8)
lens.lookAt(0,0,0)
const keyLight=new T.DirectionalLight(0xffedce,2.3)
keyLight.position.set(4,6,5)
studio.add(keyLight,new T.HemisphereLight(0xffffff,0xafa8b5,2))
const sphere=new T.SphereGeometry(1,32,22)
const materials=new Map()
function sculpt(kind){
  const root=new T.Group()
  function part(geometry,color){
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.62}))
    const mesh=new T.Mesh(geometry,materials.get(color))
    root.add(mesh)
    return mesh
  }
  function oval(c,x,y,z,w,h,d,tilt=0){
    const m=part(sphere,c)
    m.position.set(x,y,z)
    m.scale.set(w,h,d)
    m.rotation.x=tilt
    return m
  }
  function curve(c,r,...points){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    part(new T.TubeGeometry(path,36,r,10,false),c)
    for(const p of [points[0],points.at(-1)]) oval(c,...p,r,r,r)
  }
  const ink=0x281f29,cream=0xffefd1
  function eye(x,y,z){
    oval(ink,x,y,z,.095,.11,.095)
    oval(0xffffff,x+.025,y+.04,z+.076,.026,.026,.026)
  }
  const sides=[-1,1]
  if(kind==='elephant'){
    const grey=0x8792ac
    oval(grey,0,0,-.35,1,1,1.36)
    oval(grey,0,.42,.95,.83,.87,.8)
    for(const s of sides){
      oval(grey,s*.87,.38,.84,.69,.83,.23).rotation.y=s*.38
      oval(0xcc9195,s*.98,.38,.99,.44,.61,.105).rotation.y=s*.38
      eye(s*.43,.43,1.61)
      for(const z of [-1,.46]){
        oval(grey,s*.58,-.84,z,.36,.82,.39)
        for(const dx of [-.16,0,.16]) oval(cream,s*.58+dx,-1.45,z+.27,.09,.12,.09)
      }
    }
    curve(grey,.22,[0,.28,1.54],[0,-.26,1.82],[0,-.85,2.05],[.24,-1,2.36],[.52,-.72,2.46])
    curve(grey,.045,[0,.2,-1.6],[0,-.35,-1.78],[.16,-.87,-1.75])
  }else if(kind==='leopard'){
    const gold=0xe69835
    oval(gold,0,0,-.25,.69,.72,1.53)
    oval(gold,0,.49,1.12,.74,.71,.7)
    for(const s of sides){
      oval(gold,s*.52,1,1,.24,.26,.16)
      oval(ink,s*.52,1.04,1.12,.15,.16,.07)
      eye(s*.32,.59,1.73)
      oval(cream,s*.18,.27,1.77,.26,.21,.17)
      for(const z of [-1.1,.65]){
        oval(gold,s*.42,-.62,z,.24,.81,.29)
        oval(cream,s*.42,-1.31,z+.1,.26,.17,.34)
      }
      for(let j=0;j<7;j++){
        const z=-1.45+j*.34
        for(let k=0;k<4;k++){
          const a=.6+k*.62+j%2*.18
          const r=Math.sqrt(1-((z+.25)/1.53)**2)
          oval(ink,s*.67*r*Math.sin(a),.7*r*Math.cos(a),z,.089,.094,.1)
        }
      }
      for(let j=0;j<3;j++) oval(ink,s*(.12+j*.14),.93-j*.035,1.66-j*.04,.053,.065,.06)
    }
    oval(ink,0,.4,1.94,.12,.08,.07)
    curve(gold,.103,[0,.12,-1.6],[0,-.48,-2.04],[.7,-.75,-2.35],[1.05,-.22,-2.4])
    oval(ink,1.05,-.2,-2.4,.11,.18,.11)
  }else if(kind==='macaw'){
    const red=0xe73921
    oval(red,0,0,0,.67,1,.68,.42)
    oval(red,0,1,.42,.64,.65,.61)
    oval(cream,0,.94,1,.32,.35,.35)
    oval(ink,0,.71,1.19,.22,.2,.17)
    curve(0x69442c,.14,[-1.4,-1,0],[0,-.96,.12],[1.4,-1,.24])
    for(const s of sides){
      oval(cream,s*.42,1,.82,.19,.29,.23)
      eye(s*.5,1.06,.97)
      oval(0x115caa,s*.2,-1,-.96,.18,1.42,.13,.72)
      oval(0x1676bb,s*.56,-.28,-.29,.23,.92,.41,.69)
      oval(0xffbb12,s*.59,.06,-.09,.25,.62,.45,.69)
      oval(red,s*.61,.31,.12,.25,.47,.39,.69)
      for(const dx of [-.1,.1]) oval(ink,s*.29+dx,-.88,.21,.067,.14,.19)
    }
  }else{
    const pink=0xff8885
    oval(pink,0,0,-.3,.55,.56,1.06)
    curve(pink,.14,[0,.02,.48],[0,.45,1.06],[0,1.36,.6],[0,1.74,.87])
    oval(pink,0,1.72,.97,.31,.34,.4)
    oval(cream,0,1.57,1.34,.19,.19,.31,-.4)
    oval(ink,0,1.39,1.58,.14,.24,.14,-.44)
    for(const s of sides){
      eye(s*.255,1.77,1.14)
      oval(0xff625c,s*.39,.04,-.45,.23,.43,.87)
      curve(0xeb766b,.048,[s*.19,-.4,-.26],[s*.19,-1.22,-.4],[s*.19,-2,-.26])
      oval(pink,s*.19,-2,-.13,.13,.05,.23)
    }
  }
  return root
}
const models=new Map()
let active,output,drag,angle=.85
function selectModel(){
  if(!output)return
  if(active)studio.remove(active)

  if(!models.has(kind))models.set(kind,sculpt(kind))
  active=models.get(kind)
  studio.add(active)
  angle=.85
  paint()
}
function paint(){
  if(!active||viewer.hidden)return
  const w=viewer.clientWidth,h=viewer.clientHeight
  if(!w||!h)return
  if(viewer.width!==w||viewer.height!==h)output.setSize(w,h,false)
  lens.aspect=w/h
  lens.zoom=Math.min(1,lens.aspect)
  lens.updateProjectionMatrix()
  active.rotation.y=angle+(reduced.matches?0:scrollY/innerHeight*Math.PI*2)
  output.render(studio,lens)
}
for(const button of document.querySelectorAll('[data-kind]')){
  button.hidden=false
  button.onclick=()=>{
    kind=button.dataset.kind
    if(!output)output=new T.WebGLRenderer({canvas:viewer,alpha:true,antialias:true})
    modal.showModal()
    viewer.hidden=false
    viewer.focus()
    selectModel()
  }
}
toggle.onclick=()=>modal.close()
modal.onclose=()=>{viewer.hidden=true}
viewer.onpointerdown=e=>{viewer.setPointerCapture(e.pointerId);drag=e.clientX}
viewer.onlostpointercapture=()=>{drag=undefined}
viewer.onpointermove=e=>{
  if(drag===undefined)return
  angle+=(e.clientX-drag)*.015
  drag=e.clientX
  paint()
}
viewer.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    angle+=e.key==='ArrowLeft'?-.25:.25
    paint()
  }
}

window.addEventListener('scroll',paint,{passive:true})
window.addEventListener('resize',paint)
