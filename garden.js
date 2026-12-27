import * as T from './assets/three.js'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const water=document.querySelector('#water')
const ctx=water.getContext('2d')
const rand=Math.random
const drops=Array.from({length:800},()=>[rand(),rand()-.5,rand(),rand()])
function cascade(time){
  const w=water.width,h=water.height
  const scale=Math.max(w/1672,h/941)
  ctx.setTransform(scale,0,0,scale,w/2,h/2)
  ctx.clearRect(-836,-471,1672,942)
  ctx.translate(0,-316)
  ctx.strokeStyle='#f2ffff'
  for(const [start,x,speed,size] of drops){
    const t=(start+time*(.82+.35*speed))%1
    const y=405*(.13*t+.87*t*t)
    const dx=x*(34+t*39)+Math.sin(t*7+start*40)*3
    ctx.globalAlpha=.12+size*.23
    ctx.lineWidth=.6+speed*1.5
    ctx.beginPath()
    ctx.moveTo(dx,y)
    ctx.lineTo(dx+x*2,y+3+size*t*24)
    ctx.stroke()
    if(size<.35){
      ctx.fillStyle='white'
      ctx.fillRect(x*(50+200*t),406-140*speed*t*(1-t),2,2)
    }
    if(size>.92){
      ctx.globalAlpha=(1-t)*.4
      ctx.beginPath()
      ctx.ellipse(x*760,420+speed*164,t*44,t*4,0,0,Math.PI*2)
      ctx.stroke()
    }
  }
  for(let j=0;j<6;j++){
    const t=(time*.45+j/6)%1
    ctx.globalAlpha=.5*(1-t)
    ctx.beginPath()
    ctx.ellipse(0,420,30+t*240,2+t*20,0,0,Math.PI)
    ctx.stroke()
  }
}
function hideTexture(spotted){
  const c=document.createElement('canvas')
  c.width=1024;c.height=512
  const g=c.getContext('2d')
  g.fillStyle=spotted?'#dc963e':'#91857c'
  g.fillRect(0,0,1024,512)
  for(let i=0;i<320;i++){
    const x=rand()*1024,y=rand()*512
    if(spotted){
      for(let j=0;j<7;j++){
        g.fillStyle='#291e16'
        g.beginPath()
        g.ellipse(x+11*Math.sin(j),y+9*Math.cos(j),3+rand()*3,2+rand()*3,j,0,7)
        g.fill()
      }
    }else{
      g.strokeStyle='#473b3244'
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+15,y-14,x+29,y+7);g.stroke()
    }
  }
  const pixels=g.getImageData(0,0,1024,512)
  for(let i=0;i<pixels.data.length;i+=4){
    const grain=rand()*52-26
    for(let j=0;j<3;j++)pixels.data[i+j]+=grain
  }
  g.putImageData(pixels,0,0)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:spotted?.005:.035,roughness:.9})
}
const hides=new Map([[0x8792ac,hideTexture(false)],[0xe69835,hideTexture(true)]])
const studio=new T.Scene()
const sun=new T.DirectionalLight(0xffecd4,2.1)
sun.position.set(5,8,3)
const rim=new T.DirectionalLight(0xffefbb,3)
rim.position.set(-3,4,-5)
studio.add(sun,rim,new T.HemisphereLight(0xfff6ef,0x827757,1.6))
const viewer=document.querySelector('#model')
const modal=document.querySelector('dialog')
const toggle=document.querySelector('#toggle')
const sphere=new T.SphereGeometry(1,32,22)
const materials=new Map()
function sculpt(kind){
  const root=new T.Group()
  const motions=[]
  root.userData.pose=t=>motions.forEach(f=>f(t))
  let parent=root
  function joint(x,y,z){
    parent=new T.Group()
    parent.position.set(x,y,z)
    root.add(parent)
    return parent
  }
  function part(geometry,color){
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.62}))
    const mesh=new T.Mesh(geometry,hides.get(color)||materials.get(color))
    parent.add(mesh)
    return mesh
  }
  function oval(c,x,y,z,w,h,d,tilt=0){
    const m=part(sphere,c)
    m.position.set(x,y,z).sub(parent.position)
    m.scale.set(w,h,d)
    m.rotation.x=tilt
    return m
  }
  function curve(c,r,...points){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p).sub(parent.position)))
    part(new T.TubeGeometry(path,36,r,10,false),c)
    for(const p of [points[0],points.at(-1)]) oval(c,...p,r,r,r)
  }
  const ink=0x281f29,cream=0xffefd1
  function eye(x,y,z){
    oval(ink,x,y,z,.067,.072,.067)
    oval(0xffffff,x+.014,y+.02,z+.057,.014,.014,.014)
  }
  const sides=[-1,1]
  if(kind==='elephant'){
    const grey=0x8792ac
    oval(grey,0,0,-.35,1,1,1.36)
    oval(grey,0,.42,.95,.83,.87,.8)
    for(const s of sides){
      oval(grey,s*.87,.38,.84,.69,.83,.23).rotation.y=s*.38
      oval(0x85685a,s*.98,.38,.99,.44,.61,.105).rotation.y=s*.38
      eye(s*.43,.43,1.61)
      for(const z of [-1,.46]){
        const leg=joint(0,0,z)
        motions.push(t=>{
          const phase=t*3.1+(s<0?Math.PI:0)+(z<0?1.8:0)
          leg.rotation.x=.27*Math.sin(phase)
          leg.position.y=.12*Math.max(0,Math.cos(phase))
        })
        const column=part(new T.CylinderGeometry(.33,.266,1.35,24),grey)
        column.position.set(s*.58,-.88,0)
        oval(grey,s*.58,-.48,z,.36,.58,.37)
        oval(grey,s*.58,-1.48,z,.29,.16,.33)
        for(const dx of [-.16,0,.16]) oval(0x9a8771,s*.58+dx,-1.54,z+.24,.072,.077,.073)
        parent=root
      }
    }
    const trunk=joint(0,.28,1.54)
    motions.push(t=>{trunk.rotation.x=.18*Math.sin(t*2);trunk.rotation.z=.28*Math.sin(t*1.6)})
    curve(grey,.22,[0,.28,1.54],[0,-.26,1.82],[0,-.85,2.05],[.24,-1,2.36],[.52,-.72,2.46])
    parent=root
    curve(grey,.045,[0,.2,-1.6],[0,-.35,-1.78],[.16,-.87,-1.75])
  }else if(kind==='leopard'){
    const gold=0xe69835
    oval(gold,0,0,-.25,.69,.72,1.53)
    const head=joint(0,.49,1.12)
    head.scale.setScalar(.78)
    oval(gold,0,.49,1.12,.74,.71,.7)
    for(const s of sides){
      parent=head
      oval(gold,s*.52,1,1,.24,.26,.16)
      oval(ink,s*.52,1.04,1.12,.15,.16,.07)
      eye(s*.32,.59,1.73)
      oval(cream,s*.18,.27,1.77,.26,.21,.17)
      for(const z of [-1.1,.65]){
        const leg=joint(0,0,z)
        motions.push(t=>{
          const phase=t*3.1+(s<0?Math.PI:0)+(z<0?1.8:0)
          leg.rotation.x=.27*Math.sin(phase)
          leg.position.y=.12*Math.max(0,Math.cos(phase))
        })
        oval(gold,s*.42,-.39,z,.25,.62,.31)
        oval(gold,s*.42,-.98,z+.02,.139,.46,.16)
        oval(0xbb8443,s*.42,-1.31,z+.1,.18,.12,.24)
        parent=root
      }
    }
    parent=head
    oval(ink,0,.4,1.94,.12,.08,.07)
    parent=root
    curve(gold,.103,[0,.12,-1.6],[0,-.48,-2.04],[.7,-.75,-2.35],[1.05,-.22,-2.4])
    oval(ink,1.05,-.2,-2.4,.11,.18,.11)
  }else if(kind==='macaw'){
    const red=0xe73921
    oval(red,0,0,0,.67,1,.68,.42)
    oval(red,0,1,.42,.64,.65,.61)
    oval(cream,0,.94,1,.32,.35,.35)
    oval(ink,0,.71,1.19,.22,.2,.17)

    for(const s of sides){
      oval(cream,s*.42,1,.82,.19,.29,.23)
      eye(s*.5,1.06,.97)
      oval(0x115caa,s*.2,-1,-.96,.18,1.42,.13,.72)
      const wing=joint(s*.42,.25,0)
      motions.push(t=>wing.rotation.z=s*(.76*Math.sin(t*7)+.1))
      oval(red,s*.89,.28,.06,.74,.2,.52)
      for(let k=0;k<12;k++){
        const z=.52-k*.11
        const span=1.1-k*.052
        oval(0x135496,s*(1.28+span*.6),.2,z-.34,span,.065,.15).rotation.y=s*(.22+k*.041)
        oval(0xf9ba21,s*1.33,.26,z-.15,.48,.085,.125).rotation.y=s*.32
        oval(red,s*.98,.32,z-.09,.46,.089,.14).rotation.y=s*.24
      }
      parent=root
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
      const leg=joint(0,-.4,-.26)
      motions.push(t=>leg.rotation.x=.14*s*Math.sin(t*2))
      curve(0xeb766b,.048,[s*.19,-.4,-.26],[s*.19,-1.22,-.4],[s*.19,-2,-.26])
      oval(pink,s*.19,-2,-.13,.13,.05,.23)
      parent=root
    }
  }
  return root
}
const models=[...document.querySelectorAll('.wild')].map(section=>{
  const model=sculpt(section.id)
  const shadow=new T.Mesh(new T.PlaneGeometry(5,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.03,.02,.01,.7*pow(max(0.,1.-length(2.*v-1.)),2.));}'
  }))
  studio.add(model,shadow)
  return {model,shadow,section,figure:section.querySelector('figure')}
})
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,8000)
camera.position.z=4000
const output=new T.WebGLRenderer({canvas:document.querySelector('#wildlife'),alpha:true,antialias:true})
const lens=new T.PerspectiveCamera(36,1,.1,100)
lens.position.z=9
let preview,chosen,drag,angle,last=-100,dirty=true
function resize(){
  const w=innerWidth,h=innerHeight
  water.width=w;water.height=water.clientHeight
  output.setPixelRatio(Math.min(devicePixelRatio,1.5))
  output.setSize(w,h,false)
  Object.assign(camera,{left:0,right:w,top:h,bottom:0})
  camera.updateProjectionMatrix()
  dirty=true
}
function render(ms){
  if(ms-last<30||(!dirty&&reduced.matches))return
  last=ms
  dirty=false
  const t=reduced.matches?0:ms/1000
  const w=innerWidth,h=innerHeight
  if(modal.open){
    const size=viewer.clientWidth
    if(size!==viewer.width)preview.setSize(size,size,false)
    for(const {model,shadow,section} of models){
      shadow.visible=false
      model.visible=section.id===chosen
      if(!model.visible)continue
      model.position.set(0,0,0)
      model.scale.setScalar(chosen==='macaw'?.85:1)
      model.rotation.set(0,angle,0)
      model.userData.pose(t)
    }
    preview.render(studio,lens)
    return
  }
  if(w<=h && water.height!==water.clientHeight)water.height=water.clientHeight
  cascade(t)
  for(const [i,{model,shadow,figure,section}] of models.entries()){
    const rect=figure.getBoundingClientRect()
    const box=section.getBoundingClientRect()
    model.visible=(i===0||box.top<h)&&box.bottom>0
    shadow.visible=model.visible&&i!==2
    if(!model.visible)continue
    const arrive=Math.max(0,Math.min(1,box.top/h))
    const fraction=box.top/h
    const mobile=w<=h
    const side=i%2?-1:1
    const fly=i===2
    const scale=Math.min(rect.width/(fly?5.7:4.8),rect.height/(i===3?4.6:3.9))
    const step=reduced.matches?0:Math.sin(t*.55)*.075
    let x=rect.left+rect.width/2-side*(step+fraction*.32)*rect.width
    let y=mobile?rect.top+rect.height*.51+h*.055:box.top+h*.86-scale*[1.64,1.44,2,2][i]
    if(i===0){
      x+=(w*(mobile?.5:.73)-x)*arrive
      y+=(h*(mobile?.68:.85)-scale*(mobile?0:1.64)-y)*arrive
    }
    if(fly){
      x+=Math.sin(t*.79)*rect.width*.18
      y=rect.top+rect.height*(.48+Math.sin(t*1.65)*.12)
    }
    if(i===3)y-=h*(mobile?.07:.1)
    model.position.set(x,h-y+scale*.024*Math.sin(t*6.2),0)
    model.rotation.order='YXZ'
    model.rotation.set(fly?.74:0,side*(fly?.55:1.02)+.2*Math.sin(t*.6),fly?.12*Math.sin(t):0)
    model.scale.setScalar(scale)
    model.userData.pose(t)
    shadow.position.set(x,h-y-scale*[1.59,1.39,0,2][i],-scale*3)
    shadow.scale.set(scale,scale*.54,1)
  }
  output.render(studio,camera)
}
for(const button of document.querySelectorAll('[data-kind]')){
  button.hidden=false
  button.onclick=()=>{
    chosen=button.dataset.kind
    if(!preview)preview=new T.WebGLRenderer({canvas:viewer,alpha:true,antialias:true})
    angle=.8
    modal.showModal()
    viewer.hidden=false
    viewer.focus()
    dirty=true
  }
}
toggle.onclick=()=>modal.close()
modal.onclose=()=>{viewer.hidden=true;dirty=true}
viewer.onpointerdown=e=>{viewer.setPointerCapture(e.pointerId);drag=e.clientX}
viewer.onlostpointercapture=()=>{drag=undefined}
viewer.onpointermove=e=>{
  if(drag===undefined)return
  angle+=(e.clientX-drag)*.015
  drag=e.clientX
  dirty=true
}
viewer.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    angle+=e.key==='ArrowLeft'?-.25:.25
    dirty=true
  }
}
window.addEventListener('resize',resize)
window.addEventListener('scroll',()=>dirty=true,{passive:true})
reduced.addEventListener('change',()=>dirty=true)
resize()
output.setAnimationLoop(render)
