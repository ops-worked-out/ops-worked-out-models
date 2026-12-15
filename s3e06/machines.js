import * as T from 'three'
const cube=new T.BoxGeometry(), mats=new Map()
const white=0xe8eef4,slate=0x526579,black=0x223343,blue=0x24558e,steel=0x91a3b5,orange=0xf49130,yellow=0xffc534,green=0x14d6b7,red=0xd84b34,pale=0xc2d1db,kraft=0xc9a27a
const E=(t,a,b)=>{let u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.75}));return mats.get(c)}
function group(p,x=0,y=0,z=0){let o=new T.Group;p.add(o);o.position.set(x,y,z);return o}
function box(p,c,x,y,z,w,h,d){let o=new T.Mesh(cube,mat(c));p.add(o);o.scale.set(w,h,d);o.position.set(x,y,z);return o}
function batch(g){
 g.updateWorldMatrix(true,true);let m=[],cols=[],inv=g.matrixWorld.clone().invert()
 g.traverse(a=>{if(a.isMesh){m.push(inv.clone().multiply(a.matrixWorld));cols.push(a.material.color)}})
 g.clear();let o=new T.InstancedMesh(cube,mat(0xffffff),m.length)
 m.forEach((v,i)=>{o.setMatrixAt(i,v);o.setColorAt(i,cols[i])});g.add(o)
}
function lamp(p,x,y,z){
 box(p,black,x,y,z,.17,.33,.12);box(p,yellow,x,y+.04,z+.067,.145,.155,.018);box(p,red,x,y+.04,z+.093,.078,.077,.046)
 box(p,black,x,y+.26,z,.044,.23,.044);box(p,green,x,y+.4,z,.074,.108,.074)
}
function screen(g,x,y,z){
 box(g,slate,x,y,z,.36,.275,.09);box(g,black,x,y,z+.05,.318,.226,.015)
 for(let i=0;i<3;i++)box(g,i?pale:green,x-.017*i,y+.055-i*.055,z+.064,.24-.034*i,.024,.009)
}
function floor(g,x,z,w,d){
 box(g,0xd9e0e6,0,-.061,0,140,.12,140)
 box(g,0xb6c4ce,x,.003,z,w,.006,d)
}
function vlm(root){
 let s=group(root),car=group(root),load=group(root),body=group(root)
 floor(s,0,.32,3.22,3.55)
 const y0=.97,level=18,high=.29+.36*level
 for(let x of [-1.31,1.31]){
  for(let z of [-1.18,-.4,.4,1.18])box(s,slate,x,5.23,z,.093,10.45,.075)
  box(s,blue,x,5.2,0,.102,10.4,.173)
  box(s,orange,x+.065,5.2,0,.024,10.38,.08)
 }
 box(s,white,0,10.55,0,2.78,.16,2.49)
 box(s,black,0,.12,0,2.78,.22,2.48)
 box(s,white,0,5.3,-1.218,2.7,10.44,.052)
 for(let sign of [-1,1]){
  box(body,white,sign*1.384,5.31,0,.044,10.4,2.435)
  for(let i=0;i<6;i++)box(body,steel,sign*1.409,1.72*i+1.8,0,.012,.018,2.44)
 }
 box(body,white,0,5.995,1.22,2.785,9.03,.064)
 box(body,blue,0,1.61,1.256,2.78,.26,.04)
 function tray(g,y,z,hot){
  box(g,hot?orange:steel,0,y,z,2.41,.056,.69)
  for(let k of [-1,1])box(g,hot?orange:slate,0,y+.055,z+k*.334,2.4,.063,.023)
  for(let j=0;j<4;j++){
   let x=-.865+.576*j,h=.185+.02*((j+Math.round(y*10))%4)
   box(g,j%2?0xb58a5f:kraft,x,y+.028+h/2,z,.54,h,.56)
   box(g,0xf1d5a9,x,y+.032+h,z,.068,.008,.56)
   box(g,white,x-.1,y+.124,z+.284,.167,.068,.006)
  }
 }
 for(let i=0;i<25;i++)for(let k of [-1,1]){
  let y=(k>0?1.59:.29)+.36*i
  if(i!==level||k>0)tray(s,y,k*.8,false)
  for(let a of [-1,1])box(s,black,a*1.16,y-.054,k*.8,.133,.048,.7)
 }
 tray(load,0,0,true)
 for(let k of [-1,1]){
  box(car,orange,k*1.247,-.041,0,.07,.46,.68)
  box(car,slate,k*1.06,-.075,0,.18,.09,.728)
 }
 box(car,blue,0,-.162,0,2.49,.083,.721)
 box(s,white,0,.58,1.21,2.74,.68,.14);box(s,blue,0,.898,1.445,2.74,.08,.47)
 for(let x of [-1.302,1.302]){box(s,black,x,1.215,1.303,.076,.563,.098);box(s,yellow,x,1.215,1.36,.041,.52,.025)}
 box(s,slate,0,1.48,1.368,2.77,.093,.297)
 screen(s,-.91,1.7,1.52);lamp(s,1.14,1.69,1.54)
 for(let k of [-1,1])box(s,steel,k*1.05,.897,1,.16,.085,.835)
 batch(s);batch(body);batch(load);batch(car)
 return {body,pose(t){
 let y=y0+(high-y0)*(E(t,0,.23)-E(t,.39,.72)),z=-.8*(1-E(t,.24,.38))+1.26*E(t,.73,.94)
 car.position.y=y;load.position.set(0,t<.39?high:y,z)
 }}
}
function carousel(root){
 let s=group(root),r=1.23,h=2.42,l=4*h+2*Math.PI*r,carriers=[]
 function point(d){
 d=(d+l)%l
 if(d<2*h)return [d-h,r,0]
 d-=2*h
 if(d<Math.PI*r)return [h+r*Math.sin(d/r),r*Math.cos(d/r),d/r]
 d-=Math.PI*r
 if(d<2*h)return [h-d,-r,Math.PI]
 let a=(d-2*h)/r+Math.PI
 return [-h+r*Math.sin(a),r*Math.cos(a),a]
 }
 floor(s,0,.1,8.56,4.23)
 for(let j=0;j<168;j++){
  let [x,z,a]=point((j+.5)*l/168)
  for(let y of [.1,2.35])box(s,y<1?black:steel,x,y,z,.115,.112,.16).rotation.y=a
 }
 let common=group(root)
 for(let j=0;j<24;j++){
  let g=group(root);carriers.push(g)
  for(let k of [-1,1])box(g,blue,k*.221,1.235,-.285,.028,2.135,.037)
  box(g,slate,0,2.296,0,.36,.079,.2)
  for(let i=0;i<6;i++){
   let y=.189+i*.347
   box(g,slate,0,y,0,.46,.028,.629)
   box(g,j===0?orange:(j+i)%3?0x4e80b3:0x416991,0,y+.162,0,.4,.291,.593)
   box(g,j===0?yellow:steel,0,y+.295,0,.424,.029,.61)
   box(g,white,-.052,y+.15,.3,.196,.082,.01)
   box(g,black,.118,y+.21,.304,.08,.036,.011)
  }
  batch(g)
 }
 for(let x of [-4.08,4.08])for(let z of [-1.86,1.86])box(s,slate,x,1.245,z,.1,2.49,.1)
 for(let z of [-1.86,1.86])box(s,white,0,2.465,z,8.26,.16,.155)
 box(s,slate,0,1.25,-1.87,8.08,2.37,.04)
 for(let k of [-1,1]){
 box(s,white,k*4.08,1.24,0,.077,2.41,3.71)
 box(s,blue,k*2.314,.195,1.88,3.545,.36,.086)
 for(let i=0;i<34;i++)box(s,steel,k*(.61+i*.102),1.378,1.879,.011,2,.013)
 for(let i=0;i<17;i++)box(s,steel,k*2.303,.426+.116*i,1.88,3.465,.014,.012)
 box(s,yellow,k*.53,1.24,1.913,.087,2.48,.094)
 }
 screen(s,-.855,1.52,2.01);lamp(s,.77,1.32,2)
 batch(s)
 return {pose(t){carriers.forEach((g,i)=>{let [x,z,a]=point(h+i*l/24-6*l/24*(1-E(t,.04,.85)));g.position.set(x,0,z);g.rotation.y=a})}}
}
function grid(root){
 let s=group(root),dx=.46154,dz=.65,H=5.51,source=3,track=4
 let X=i=>(i-4.5)*dx,Z=i=>(i-4.5)*dz
 floor(s,.29,0,6.02,7.38)
 function bin(g,x,y,z,c){
  box(g,c,x,y+.149,z,.4,.294,.594)
  box(g,c===orange?yellow:0x95a9b8,x,y+.307,z,.418,.025,.61)
  box(g,black,x,y+.245,z+.3,.126,.038,.007)
  box(g,c===orange?orange:0x5b7185,x,y+.317,z,.35,.016,.533)
 }
 for(let i=0;i<10;i++)for(let j=0;j<10;j++)for(let k=0;k<16;k++){
 if(i===source&&j===track&&k>=14)continue
 bin(s,X(i),.115+k*.33,Z(j),(i+j+k)%3?0x7f98ad:0x68829e)
 }
 for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)box(s,blue,X(i-.5),H/2,Z(j-.5),.025,H,.024)
 for(let i=0;i<=10;i++){
 box(s,steel,X(i-.5),H,0,.034,.086,dz*10+.03)
 box(s,pale,0,H,Z(i-.5),dx*10+.03,.084,.027)
 }
 const px=X(11),pz=Z(track)
 for(let k of [-1,1]){
 box(s,pale,X(10.5),H,pz+k*dz/2,dx*2.04,.084,.029)
 box(s,blue,px+k*dx/2,H/2,pz-.325,.033,H,.031)
 box(s,blue,px+k*dx/2,H/2,pz+.325,.033,H,.031)
 box(s,white,px+k*.25,3.479,pz,.035,3.95,.64)
 }
 box(s,steel,px+dx*.5,H,pz,.034,.084,.65)
 box(s,slate,px,.48,pz,.609,.96,.79)
 box(s,blue,px,.979,pz,.623,.042,.804)
 box(s,white,px+.29,3.456,pz,.049,3.99,.68)
 box(s,black,px+.295,1.218,pz,.041,.431,.684)
 for(let k of [-1,1])box(s,yellow,px+.326,1.218,pz+k*.326,.06,.502,.042)
 lamp(s,px+.318,1.45,pz+.44)
 for(let k of [-1,1]){
 for(let i=0;i<8;i++)box(s,yellow,-2.58+i*.731,1,k*3.52,.043,2,.046)
 for(let j=0;j<9;j++)box(s,yellow,k*2.57,1,-3.52+j*.88,.048,2,.048)
 for(let j=0;j<20;j++){
 box(s,steel,0,.08+j*.1,3.52*k,5.15,.012,.012)
 box(s,steel,k*2.57,.08+j*.1,1.75,.014,.012,3.52)
 box(s,steel,k*2.57,.08+j*.1,-2.11,.014,.012,2.82)
 }
 }
 for(let j=0;j<20;j++)box(s,steel,-2.57,.08+j*.1,-.35,.014,.012,.7)
 batch(s)
 function robot(c){
 let g=group(root),h=group(root),load=group(root)
 box(g,white,0,.543,0,.434,.231,.625);box(g,c,0,.583,0,.44,.057,.633)
 box(g,black,0,.686,0,.32,.055,.495)
 box(g,green,.105,.719,.121,.07,.018,.115)
 let lines=[]
 for(let a of [-1,1])for(let k of [-1,1]){
 box(g,slate,a*.213,.22,k*.302,.017,.428,.021)
 box(g,black,a*.218,.079,k*.26,.023,.072,.11)
 lines.push(box(g,black,a*.152,0,k*.212,.009,1,.009))
 }
 box(h,slate,0,0,0,.389,.032,.569)
 bin(load,0,0,0,c===orange?orange:0x68829e);batch(load)
 return (x,y,by)=>{g.position.set(x,H,pz);h.position.set(x,y,pz);load.position.set(by[0],by[1],pz)
 lines.forEach(l=>{l.scale.y=H+.431-y;l.position.y=.431-l.scale.y/2})}
 }
 const first=robot(blue),second=robot(orange),top=.115+15*.33,low=top-.33,up=H+.074
 return {pose(t){
 let x=X(source),a=x-3*dx*E(t,.165,.296),b=X(8)+(x-X(8))*E(t,.293,.426)+(px-x)*E(t,.595,.78)
 let y=top+(up-top)*E(t,.083,.16)
 first(a,y+.341+(up-top)*(1-E(t,0,.077)),[a,y])
 let z=low+(up-low)*E(t,.51,.59)-(up-1)*E(t,.785,.972)
 second(b,z+.341+(up-low)*(1-E(t,.427,.505)),[t<.51?x:b,z])
 }}
}
export function engine(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
 let scenes={},cam=new T.OrthographicCamera(-1,1,1,-1,.02,120)
 function select(k){
 if(!scenes[k]){
 let sc=new T.Scene;sc.background=new T.Color(0xe9eff3);sc.add(new T.HemisphereLight(0xffffff,0xbac6d5,2.08))
 let sun=new T.DirectionalLight(0xfff8ee,2.2);sun.position.set(5,9,6);sc.add(sun)
 scenes[k]={sc,...[vlm,carousel,grid][k](sc)}
 }return scenes[k]}
 function size(w,h){renderer.setSize(w,h,false)}
 function frame(k,t,view=0,manual=false){
 let ob=select(k);ob.pose(t)
 const a=canvas.width/canvas.height
 let [eye,aim,half,width]=[
 [[10,8,4.9],[0,5.23,0],5.99,3.36],
 [[4.6,6,10],[0,1,0],3.46,4.87],
 [[11,11,9],[.16,3.49,0],5.49,5.51]][k]
 if(k===0&&view===1){eye=[6,3.5,6];aim=[0,1.73,.33];half=2.01;width=2.37}
 if(k===1&&view===1){eye=[0,4.1,8];aim=[0,1.17,1.2];half=1.82;width=3.22}
 if(k===2&&view===1){eye=[4,11,6];aim=[.2,5.6,-.3];half=2.56;width=3.18}
 if(k===2&&view===2){eye=[10,7,4];aim=[2.5,3.29,-.28];half=3.71;width=2.39}
 if(k===0)ob.body.visible=view===2
 let z=Math.max(half,width/a);cam.top=z;cam.bottom=-z;cam.left=-z*a;cam.right=z*a;cam.updateProjectionMatrix()
 if(!manual){cam.position.set(...eye);cam.lookAt(...aim)}
 renderer.render(ob.sc,cam);return aim
 }
 return {size,frame,cam}
}

import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=id=>document.getElementById(id),cv=$('clipc'),app=engine(cv),orbit=new OrbitControls(app.cam,cv)
let k=+document.body.dataset.mode,t=0,play=true,prev=performance.now(),v=0,slow=false
orbit.enablePan=false;orbit.minZoom=.55;orbit.maxZoom=5;orbit.maxPolarAngle=1.54
function draw(){
 app.frame(k,t,v,true);$('seek').value=t
 $('status').textContent=k===0?(t<.23?'Lift rises':t<.39?'Tray extraction':t<.72?'Lift descends':t<.94?'Tray transfer':'Tray presented'):k===1?(t<.85?'Carrier indexing':'Carrier aligned'):(t<.29?'Lift the top bin':t<.51?'Position the second robot':t<.595?'Raise the requested bin':t<.78?'Transfer to port':'Lower to port')
}
function reset(){app.size(cv.clientWidth,cv.clientHeight);app.cam.zoom=1;orbit.target.set(...app.frame(k,t,v));orbit.update();draw()}
function run(b){play=b;$('play').textContent=b?'Pause':t>=1?'Replay':'Play'}
$('play').onclick=()=>{if(t>=1)t=0;run(!play)}
$('restart').onclick=()=>{t=0;run(true);draw()}
$('reset').onclick=reset
$('views').onchange=()=>{v=+$('views').value;reset()}
$('speed').onclick=()=>{slow=!slow;$('speed').textContent=slow?'Normal speed':'Slow motion'}
$('seek').oninput=()=>{t=+$('seek').value;run(false);draw()}
function frame(now){if(play){t=Math.min(1,t+Math.min(100,now-prev)/[14500,9000,18500][k]*(slow?.4:1));draw();if(t===1)run(false)}prev=now;requestAnimationFrame(frame)}
orbit.addEventListener('change',draw)
addEventListener('resize',reset);reset();requestAnimationFrame(frame)
