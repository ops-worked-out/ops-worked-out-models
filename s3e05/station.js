import * as D from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const canvas=document.getElementById('clipc'),r=new D.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
r.setPixelRatio(Math.min(devicePixelRatio,1.5))
const scene=new D.Scene(),cam=new D.OrthographicCamera(-1,1,1,-1,.01,80)
scene.background=new D.Color(0xe7ecf0)
scene.add(new D.HemisphereLight(0xffffff,0xb4c0cd,2.1))
let sun=new D.DirectionalLight(0xfff9ee,2.1);sun.position.set(-3,7,3);scene.add(sun)
const steel=0x7c8998,rail=0x37475a,belt=0x475461,orange=0xf39b24,blue=0x2264bc,mint=0x1ee3c4
const cube=new D.BoxGeometry(),materials={},group=p=>{let g=new D.Group;p.add(g);return g}
function b(p,c,x,y,z,w,h,d){
 let m=new D.Mesh(cube,materials[c]??=new D.MeshStandardMaterial({color:c,roughness:.77}));m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m
}
b(scene,0xd3dbe0,0,-.051,0,100,.1,100)
function conveyor(p,x,z,l,w,turn=false){
 let g=group(p);g.position.set(x,0,z);if(turn)g.rotation.y=Math.PI/2
 b(g,belt,0,.84,0,l,.12,w)
 for(let k of [-1,1]){
 b(g,steel,0,.795,k*w/2,l,.14,.048)
 b(g,rail,0,.73,k*w/2,l,.025,.049)
 for(let i=.23;i<l;i+=1.32){
 b(g,steel,i-l/2,.37,k*(w/2-.055),.056,.74,.056)
 b(g,rail,i-l/2,.026,k*(w/2-.055),.11,.052,.11)
 }}
}
function tray(p){
 let g=group(p);b(g,rail,0,.029,0,.58,.058,.45)
 for(let k of [-1,1]){b(g,0xc69a68,0,.185,.174*k,.51,.254,.016);b(g,0xb58a5f,k*.247,.185,0,.016,.254,.34)}
 b(g,0xe8ddd1,0,.196,.184,.136,.072,.005)
 for(let k of [-1,1])for(let j of [-1,1])b(g,0xe7c798,k*.115,.19,j*.078,.21,.264,.138)
 g.position.y=.9;return g
}
function tote(p,x,z){
 let g=group(p);g.position.set(x,.9,z);b(g,blue,0,.025,0,.52,.05,.4)
 for(let s of [-1,1]){
 b(g,blue,s*.25,.14,0,.024,.26,.4);b(g,blue,0,.14,s*.19,.52,.26,.022)
 b(g,0x5287cc,0,.26,s*.19,.55,.035,.04)
 for(let x of [-.2,-.16,.16,.2])b(g,blue,x,.13,s*.205,.016,.24,.016)}
 b(g,0xffffff,0,.129,.204,.215,.11,.005);return g
}
const units=[]
function station(x){
 let g=group(scene);g.position.x=x
 conveyor(g,0,.25,2.45,.72,true);conveyor(g,.92,1.13,.78,.64)
 for(let k of [-.39,1.35])b(g,steel,k,1.22,.75,.055,.92,.06)
 b(g,rail,.48,1.68,.75,1.8,.095,.09)
 b(g,rail,.46,1.43,.75,.46,.32,.055);b(g,0x182731,.46,1.43,.781,.419,.269,.008)
 for(let i=0;i<3;i++)b(g,i?0xb1c5cb:mint,.415,1.5-.068*i,.79,.26-i*.054,.024,.01)
 let a=b(g,mint,0,1.671,.803,.37,.06,.016),c=b(g,blue,.92,1.671,.803,.37,.06,.016)
 b(g,orange,1.29,.94,1.39,.14,.105,.12);b(g,0xcd3330,1.29,1.018,1.39,.07,.06,.065)
 let t=tote(g,.92,1.13),load=b(t,0xe7c798,0,.16,0,.21,.22,.138)
 let q=Array.from({length:3},()=>tray(g))
 units.push({g,a,c,load,q})
}
for(let i=-4;i<=4;i++)station(i*2.19)
for(let z of [-1.36,-2.2])conveyor(scene,0,z,21,.76)
for(let i of [-1,1])conveyor(scene,i*10.89,-1.78,1.6,.74,true)
let traffic=Array.from({length:26},()=>tray(scene))
const smooth=p=>(p=Math.max(0,Math.min(p,1)),p*p*(3-2*p))

const $=s=>document.getElementById(s),orbit=new OrbitControls(cam,canvas)
orbit.enablePan=false;orbit.minZoom=.45;orbit.maxZoom=6;orbit.maxPolarAngle=1.51
let wide=document.body.dataset.mode==='bank',time=0,playing=true,last=performance.now()
function fit(){
 let w=canvas.clientWidth,h=canvas.clientHeight,a=w/h
 r.setSize(w,h,false)
 let zoom=wide?Math.max(6.15,11.65/a):Math.max(1.29,1.49/a)
 cam.top=zoom;cam.bottom=-zoom;cam.left=-zoom*a;cam.right=zoom*a;cam.updateProjectionMatrix()
}
function reset(){
 cam.zoom=1;cam.position.set(...(wide?[4,15,12]:[2.32,3.85,5.82]))
 orbit.target.set(...(wide?[0,.8,-.42]:[.39,1.04,.96]))
 fit();orbit.update()
}
function update(){
 units.forEach(({a,c,load,q},i)=>{
 let u=i===4?time/9:Math.min(.99,Math.max(0,(time-(i*3%8))*.15))
 a.material=materials[u<.68?mint:rail];c.material=materials[u>=.68?mint:blue]
 load.visible=u>=.68;q[0].children.at(-1).visible=!load.visible
 q.forEach((v,j)=>v.position.z=1.14-j*.67-.53*(1-smooth(u/.45)))
 })
 traffic.forEach((g,i)=>{let s=(i*45.24/26+time*.87)%45.24;g.position.x=s<21.78?s-10.89:s<22.62?10.89:s<44.4?33.51-s:-10.89;g.position.z=s<21.78?-2.2:s<22.62?-2.2+s-21.78:s<44.4?-1.36:-1.36-(s-44.4)})

 $('status').textContent=wide?'Nine stations · two conveyor lanes':time<4.05?'Bring · source tray advances':time<6.12?'Pick · source light on':'Confirm · item in order tote'
 $('seek').value=time;r.render(scene,cam)
}
function run(v){playing=v;$('play').textContent=v?'Pause':time>=9?'Replay':'Play'}
function frame(now){if(playing){time=Math.min(9,time+Math.min(.1,(now-last)/1000));update();if(time>=9)run(false)}last=now;requestAnimationFrame(frame)}
$('play').onclick=()=>{if(time>=9)time=0;run(!playing)}
$('restart').onclick=()=>{time=0;run(true);update()}
$('seek').oninput=()=>{time=+$('seek').value;run(false);update()}
$('reset').onclick=()=>{reset();update()}
orbit.addEventListener('change',()=>r.render(scene,cam))
addEventListener('resize',()=>{fit();update()});reset();update();requestAnimationFrame(frame)
