import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const $=id=>document.getElementById(id),screenEl=$('world'),sin=Math.sin,cos=Math.cos,PI=Math.PI,V=T.Vector3
let seed=342
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
const renderer=new T.WebGLRenderer({canvas:screenEl,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.15,115)
scene.background=new T.Color(0x325888)
scene.fog=new T.FogExp2(0x346394,.019)
const hemi=new T.HemisphereLight(0xb6cbff,0x596fc9,1.19),sun=new T.DirectionalLight(0xffedcd,2.75)
sun.position.set(1,11,-7);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:35})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.0002
scene.add(hemi,sun)
function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(p,...a){return add(p,new T.Group(),...a)}
const stone=new T.IcosahedronGeometry(1,0),rock=new T.DodecahedronGeometry(1),ball=new T.SphereGeometry(1,20,14),cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,2,.095),rod=new T.CylinderGeometry(.76,1,1,8),cone=new T.ConeGeometry(1,1,7),leaf=new T.OctahedronGeometry()
const lit=new T.MeshStandardMaterial({roughness:.83,flatShading:true}),bright=new T.MeshBasicMaterial(),smooth=new T.MeshStandardMaterial({roughness:.58}),gold=new T.Color(4,1.6,.24),hot=new T.Color(7,3,1)
let batches=new Map()
function obj(p,g,col,x,y,z,w,h,d,m=lit){
 let o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d)
 if(!batches.has(p))batches.set(p,new Map())
 let k=g.id+'-'+m.id,B=batches.get(p)
 if(!B.has(k))B.set(k,{g,m,list:[]})
 B.get(k).list.push([o,new T.Color(col)])
 return o
}
function flush(){
 for(let [p,B] of batches)for(let {g,m,list} of B.values()){
 let mesh=new T.InstancedMesh(g,m,list.length)
 list.forEach(([o,col],i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,col)})
 mesh.receiveShadow=mesh.castShadow=m!==bright;p.add(mesh)
 }
 batches.clear()
}
function stick(p,a,b,r,color,g=rod,m=lit){
 let d=b.clone().sub(a),v=a.clone().lerp(b,.5),o=obj(p,g,color,...v,r,d.length(),r,m)
 o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o
}
function texture(){
 const a=document.createElement('canvas');a.width=a.height=128;let c=a.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 ;[1,.74,.38,.2,.11,.06,.03,.01,0].forEach((v,i)=>g.addColorStop(i/8,'rgba(255,255,255,'+v+')'))
 c.fillStyle=g;c.fillRect(0,0,128,128);return new T.CanvasTexture(a)
}
const halo=texture(),mats={}
function glow(p,x,y,z,size,color=0xff8521,opacity=.72){
 let k=color+'-'+opacity
 let m=mats[k]??=new T.SpriteMaterial({map:halo,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false})
 let a=add(p,new T.Sprite(m),x,y,z);a.scale.setScalar(size);return a
}
const water=new Reflector(new T.PlaneGeometry(160,160),{textureWidth:1024,textureHeight:640,multisample:0})
water.rotation.x=-PI/2;water.position.y=-.47;scene.add(water)
const wm=water.material
wm.uniforms.clock={value:0};wm.uniforms.wave={value:new V(0,0,-10)}
wm.vertexShader='varying vec2 world;\n'+wm.vertexShader.replace('vUv =','world=position.xy;vUv =')
wm.fragmentShader='varying vec2 world;uniform float clock;uniform vec3 wave;\n'+wm.fragmentShader.replace(/vec4 base =[^]*?#include <tonemapping_fragment>/,`
 vec2 p=world;float t=clock;
 vec2 q=vec2(p.x+p.y,p.x-p.y);
 float a=sin(q.x*4.+sin(q.y*8.+t)*1.5+t)+sin(q.y*14.-t+sin(q.x*2.7+t))+sin(q.y*32.+t*2.+3.*sin(q.x*4.1-t*.7));
 float r=distance(p,wave.xy)-3.*(t-wave.z);
 float pulse=exp(-abs(r)*2.8)*max(0.,1.-(t-wave.z)*.55);
 vec2 uv=vUv.xy/vUv.w+vec2(.0009*a,.003*a+.023*pulse*sin(r*18.));
 vec3 refl=texture2D(tDiffuse,uv).rgb;
 float mist=1.-smoothstep(-27.,-6.,q.y);
 vec3 lake=mix(vec3(.006,.037,.063),vec3(.012,.19,.205),.5+.45*sin(q.x*.62+q.y*.5));
 vec3 col=lake*.52+refl*(.37+.065*a)+.24*pulse*vec3(.48,.92,1.)+smoothstep(2.52,3.,a)*vec3(.07,.17,.22);
 gl_FragColor=vec4(mix(col,vec3(.16,.44,.55),mist*.42),1.);
 #include <tonemapping_fragment>`)
function grass(p,x,y,z,count,r){
 for(let j=0;j<count;j++){
 let a=rand()*6.28,b=r*Math.sqrt(rand()),h=.035+rand()**3*.25
 obj(p,leaf,pick([0x939d3a,0x388151,0x88aa48,0xb7bd46,0x297460]),x+b*cos(a),y+h*.53,z+b*sin(a),.024,h,.026).rotation.z=rand()-.5
 if(rand()<.09)obj(p,stone,pick([0xffc248,0xff6587,0xfffadc]),x+b*cos(a),y+h*1.35,z+b*sin(a),.046,.048,.045)
 }}
function mound(p,x,z,r){
 obj(p,rock,0x28384e,x,-.62,z,r,.72,r)
 for(let j=0;j<20;j++){let a=rand()*6.28,b=rand()*r
 obj(p,rock,pick([0x285843,0x427844,0x668338]),x+cos(a)*b,-.2,z+sin(a)*b,.36*r,.27,.39*r)}
 grass(p,x,.04,z,110,r*.93)
}
function sakura(p,x,z,s){
 let tree=group(p,x,0,z);tree.scale.setScalar(s)
 function branch(a,angle,h,w,depth){
 let b=a.clone().add(new V(cos(angle)*h*(depth===3?.24:.93),h*(.55+rand()*.63),sin(angle)*h))
 stick(tree,a,b,w,0x38212c);obj(tree,rock,0x402631,...b,w*.86,w*.88,w*.86)
 if(depth>0){for(let j=-1;j<2;j++)branch(b,angle+j*1.35+rand()*.7,h*(.58+.21*rand()),w*.59,depth-1)}
 else{
 for(let j=0;j<11;j++){
 let X=b.x+rand()*1.14-.57,Y=b.y+rand()*.64-.33,Z=b.z+rand()*1.14-.57
 obj(tree,stone,pick([0xeb5880,0xbf3565,0xff8a91,0xf86188]),X,Y,Z,.46,.31,.43).rotation.y=rand()*6
 for(let k=0;k<12;k++){
 let a=rand()*6.28,v=rand()*2-1,r=Math.sqrt(1-v*v)*.47,u=rand()*.12+.049
 obj(tree,leaf,v>.25?pick([0xffb3a5,0xff95ae,0xffd1ba]):pick([0xff6586,0xef5386,0xff92ae,0xb83a6a]),X+cos(a)*r,Y+v*.31,Z+sin(a)*r,u,u*.55,u*.93).rotation.set(rand(),a,rand()-.5)
 }
 }
 }}
 branch(new V(0,-.2,0),.14,1.55,.29,3)
}
function lantern(p,x,y,z,k=1){
 const dark=0x392136
 obj(p,rod,gold,x,y,z,.18*k,.4*k,.18*k,bright)
 for(let a of [-1,1])obj(p,cube,dark,x,y+a*.213*k,z,.36*k,.07*k,.36*k)
 for(let j=-1;j<=1;j++)obj(p,rod,0xffb639,x,y+j*.095*k,z,.184*k,.014*k,.184*k,bright)
 glow(p,x,y,z,2.65*k);glow(p,x+.1*k,y,z+.12*k,.65*k,0xffd452)
}
function shrine(p){
 let dark=0x24182b,red=0xf1380e
 for(let a of [-1,1]){
 let x=a*.68
 obj(p,rod,red,x,1,0,.142,2,.142)
 obj(p,rod,dark,x,.21,0,.17,.5,.17)
 for(let y of [.44,1.59,1.96])obj(p,rod,0xf79d38,x,y,0,.162,.065,.162)
 obj(p,round,0x374051,x,.04,0,.43,.22,.46)
 lantern(p,a*.98,1.22,0,.94)
 obj(p,cube,dark,a*.98,1.52,0,.02,.28,.02)
 }
 obj(p,cube,red,0,1.62,0,2.35,.13,.14)
 obj(p,cube,red,0,1.96,0,2.64,.18,.25)
 for(let i=-12;i<=12;i++){
 let x=i*.12,y=2.1+.19*(i/12)**4
 obj(p,cube,dark,x,y,0,.135,.18,.42).rotation.z=.45*(i/12)**3
 obj(p,cube,0xfaab46,x,y+.095,0,.135,.022,.43).rotation.z=.45*(i/12)**3
 obj(p,rod,0x38354b,x,y+.127,0,.065,.51,.065).rotation.x=1.57;obj(p,ball,0xffb335,x,y+.127,.253,.034,.034,.022,bright);if(Math.abs(i)<6){
 obj(p,ball,0xe3aa55,x,1.28+.18*(i/6)**2,0,.082,.032,.04)
 if(i%2===0)obj(p,cube,0xffedd0,x,1.18+.18*(i/6)**2,0,.06,.19,.015).rotation.z=-.2
 }}
 obj(p,cube,0xf6a345,0,1.84,.17,.35,.48,.07)
 obj(p,cube,dark,0,1.84,.21,.3,.43,.04)
 obj(p,cube,gold,0,1.84,.24,.13,.13,.02,bright).rotation.z=.785
}
const env=group(scene)
function landscape(){
 for(let i=0;i<96;i++){
 let a=i*2.4,r=19+rand()*39,h=rand()*18+4,x=cos(a)*r,z=sin(a)*r
 obj(env,rock,0x243650,x,-1,z,4+rand()*5,h,5).rotation.y=a
 for(let j=0;j<7;j++){
 let X=x+rand()*7,Z=z+rand()*7
 for(let k=0;k<4;k++)obj(env,cone,0x0b3841,X,h*.65+k*1.1,Z,2-k*.36,4,2-k*.36)
 }}
 for(let i=0;i<74;i++){
 let a=rand()*6.28,r=10+rand()*6,x=cos(a)*r,z=sin(a)*r
 if(x+z>4)continue
 obj(env,rock,0x1e3640,x,-.6,z,1.9,rand()*1.6+1,1.8)
 for(let j=0;j<5;j++)obj(env,cone,0x103e44,x,j*.78+.6,z,1.55-.23*j,2.7,1.55-.23*j)
 }
 for(let [x,z,k] of [[-8,4,1.06],[4,-8,1.16],[-7,-6,1.32],[8.6,-4.7,.76],[-4.7,8.6,.78],[-10,0,1.4],[0,-11,1.32]]){
 mound(env,x,z,1.8);sakura(env,x,z,k)
 for(let j=0;j<3;j++){
 let a=j*2.1,X=x+cos(a)*k*1.37,Z=z+sin(a)*k*1.37
 lantern(env,X,1.85*k,Z,k);obj(env,rod,0x38212c,X,2.43*k,Z,.013,1.1*k,.013)
 }}
 for(let i=0;i<114;i++){
 let x=rand()*24-12,z=rand()*24-12
 if(Math.hypot(x,z)<6.7)continue
 if(i%3===0){lantern(env,x,-.12,z,1.15);obj(env,cube,0x361929,x,-.42,z,.53,.12,.53)}
 else for(let j=0;j<10;j++){
 let X=x+rand()*1.55,Z=z+rand()*1.55,r=.06+rand()*.21
 obj(env,rod,pick([0x286857,0x196357,0x40835f]),X,-.458+rand()*.015,Z,r,.025,r)
 if(j===0)for(let k=0;k<10;k++){let a=k*.63
 obj(env,leaf,k%2?0xffbac9:0xef649b,X+.09*cos(a),-.38,Z+.09*sin(a),.067,.14,.07).rotation.set(sin(a),0,-cos(a))}
 }}
 for(let i=0;i<1800;i++){
 let x=rand()*24-12,z=rand()*24-12
 obj(env,leaf,pick([0xfa8d8a,0xffcb97,0xeb5689]),x,-.45,z,.02+rand()*.037,.01,.024).rotation.y=rand()*6
 }
 flush()
}
const hero=group(scene),body=group(hero),scarf=[]
function fox(){
 const white=0xfff5dc,black=0x241733
 obj(body,ball,white,0,.49,0,.305,.39,.27,smooth)
 obj(body,ball,white,0,.99,0,.485,.42,.424,smooth)
 obj(body,ball,black,0,.973,.239,.414,.303,.234,smooth)
 for(let a of [-1,1]){
 obj(body,cone,white,.29*a,1.35,0,.19,.56,.18).rotation.z=-a*.31
 obj(body,cone,0xf78576,.305*a,1.395,.075,.102,.37,.11).rotation.z=-a*.31
 obj(body,ball,hot,.154*a,.996,.457,.044,.096,.026,bright)
 obj(body,ball,0x291832,a*.14,.128,.045,.099,.144,.143,smooth)
 obj(body,ball,white,a*.3,.47,.02,.088,.193,.098,smooth).rotation.z=a*.3
 }
 obj(body,ball,0xff2409,0,.686,.015,.381,.13,.35,smooth)
 obj(body,cube,0xff511a,0,1.3,.308,.106,.106,.04,bright).rotation.z=.785
 for(let i=0;i<14;i++){let p=group(body);obj(p,cube,i>11?0xff9d36:0xfe2812,0,0,0,.09,.16,.054);scarf.push(p)}
 add(body,new T.PointLight(0xfff0cc,.31,2.6),.2,1.8,.85)
 flush()
}
const board=group(scene)
const invisible=new T.MeshBasicMaterial({visible:false});let pads=[],portal,targets=[]
function build(){
 board.traverse(o=>{if(o.isInstancedMesh)o.dispose()});board.clear();pads=[];targets=[]
 sun.color.set([0xffedcd,0xffcb92,0xb7daff,0xffb29e,0xb5ffed,0xffc28a,0xd1bbff,0xffedb5][level]);scene.fog.color.set([0x346394,0x63376d,0x203774,0x903d47,0x1e6066,0x944065,0x44236e,0x985e6c][level]);env.scale.set(1+.18*(n-5),1,1+.18*(n-5)); seed=level+214
 for(let i=0;i<tiles.length;i++){
 let kind=tiles[i];if(!kind)continue
 let p=group(board,(i%n-(n-1)/2)*2.12,0,(Math.floor(i/n)-(n-1)/2)*2.12)
 pads[i]=p
 if('TP'.includes(kind)){mound(p,0,0,1.14);if(kind==='T')sakura(p,0,0,i===0||i===1?.59:.38);else for(let j=0;j<4;j++)obj(p,cone,0x197261,0,.6+j*.48,0,1-j*.16,1.85,1-j*.16);continue}
 obj(p,round,0x354256,0,-.478,0,1.94,.69,1.94)
 obj(p,round,0x747b89,0,-.16,0,1.88,.32,1.88)
 obj(p,round,pick([0xa2acbe,0x99a3b6,0xb3b4ba]),0,-.074,0,1.71,.16,1.71)
 for(let a of [-1,1]){
 obj(p,cube,0x555872,.704*a,.009,0,.015,.006,1.43)
 obj(p,cube,0x555872,0,.009,.704*a,1.43,.006,.015)
 for(let b of [-1,1]){
 obj(p,cube,0xc99343,.68*a,.014,.68*b,.132,.007,.132).rotation.y=.785
 if(rand()<.7){
 obj(p,rock,0x678034,.808*a,-.025,.798*b,.248,.111,.24)
 grass(p,.808*a,.037,.798*b,30,.19)
 }}}
 for(let j=0;j<36;j++)obj(p,leaf,pick([0xe57d78,0xffbeb1,0xaca78c]),rand()*1.6-.8,.015,rand()*1.6-.8,.046,.006,.023).rotation.y=rand()*6
 let mark=group(p);p.mark=mark
 for(let a of [-1,1])for(let b of [-1,1]){
 obj(mark,cube,hot,a*.66,.023,b*.54,.044,.018,.27,bright)
 obj(mark,cube,hot,a*.54,.023,b*.66,.27,.018,.044,bright)}
 obj(mark,cube,hot,0,.024,0,.167,.015,.167,bright).rotation.y=.785
 let target=add(p,new T.Mesh(cube,invisible),0,0,0);target.scale.set(2.12,kind==="F"||kind==="E"?1.5:.18,2.12);target.index=i;targets.push(target)
 if(kind==='F'){
 let f=p.fire=group(p)
 obj(f,ball,hot,0,0,0,.15,.235,.15,bright)
 obj(f,cone,gold,0,.22,0,.154,.53,.142,bright).rotation.z=-.16
 glow(f,0,0,0,2.8,0xff8505,1);glow(f,0,.05,.1,1.25,0xffbd20,1)
 add(f,new T.PointLight(0xff840a,3.8,3.8),0,0,0)
 for(let j=0;j<10;j++)obj(f,leaf,gold,rand()*.66-.33,rand()*.8,rand()*.66-.33,.013,.046,.013,bright)
 }
 if(kind==='E'){
 p.rotation.y=1.07;shrine(p);portal=group(p)
 glow(portal,0,.72,0,3.9,0xffca59,1);add(portal,new T.PointLight(0xffca55,6,4),0,.8,0)
 for(let j=0;j<47;j++)obj(portal,leaf,hot,rand()-.5,rand()*1.4,rand()*.3,.016,.06,.016,bright)
 }
 }
 flush()
}
const motes=new T.InstancedMesh(leaf,bright,570),dummy=new T.Object3D()
scene.add(motes);motes.frustumCulled=false
for(let j=0;j<570;j++)motes.setColorAt(j,j%4?new T.Color(0xffa6bb):gold)
function drift(t){
 for(let j=0;j<570;j++){
 let a=j*871.127
 dummy.position.set(11*sin(a)+sin(t*.7+a*2),((a-t*(j%4?.53:.15))%8+8)%8-.5,11*cos(a*3.1)+cos(t+a))
 dummy.rotation.set(t+a,a,t*.8+a)
 let r=j%4?.062:.025*(1+.6*sin(a+t*3))
 dummy.scale.set(r,r*.43,r*.64);dummy.updateMatrix();motes.setMatrixAt(j,dummy.matrix)
 }
 motes.instanceMatrix.needsUpdate=true
}
const maps=[
['..PFE','.T.oo','Fooo.','o.oo.','SooF.'],
['.T.FE','Fooo.','oo.oo','.Fo.o','So.oo'],
['..oFE','Foooo','ooToF','oo.oo','SooF.'],
['T..ooE','.Foooo','oo..oF','o.oooo','ooo.oo','S.Foo.'],
['.FoooE','oo..o.','o.oFoT','oooooo','.o..oF','Sooooo'],
['T.ooFE','oFo.oo','o.oooo','oo.o.F','Fo.ooo','Sooo.T'],
['..Foo.E','.oo.ooo','oo.oooF','o.To.o.','Fooo.oo','.o.ooo.','SooF..T'],
['T.oooFE','.oo.o.o','Fo.ooo.','oo.o.oF','.oFo.oo','oo..oo.','SooFo.T']]
const names=['First Light','The Crossing','Hollow Sky','Drifting Isles','Quiet Thunder','Afterglow','Falling Stars','Last Horizon']
let level=0,tiles,pos,path,embers,end,n,hover=-1,motion,advice=-1,face=1,won=false,particles=[],cache={},zoom,flash=0
function neighbors(p){return [p-n,p+1,p+n,p-1].filter(i=>tiles[i]&&Math.abs(i%n-p%n)+Math.abs(Math.floor(i/n)-Math.floor(p/n))===1)}
function valid(i){return tiles[i]&&!['T','P'].includes(tiles[i])&&!path.includes(i)&&(i!==end||embers.every(e=>path.includes(e)))}
function solve(p=pos){
 if(p===end)return [p]
 for(let i of neighbors(p).filter(valid)){
 path.push(i);let route=solve(i);path.pop()
 if(route)return [p,...route]
 }
}
function xy(i){return [(i%n-Math.floor(i/n))*72,(i%n+Math.floor(i/n)-n+1)*36]}
const browserSaveKey='astra-games/emberfall/garden'
const browserPlay=location.protocol==='http:'||location.protocol==='https:'

function loadGarden(){
 let saved=Number(window.savedGarden??0)
 if(browserPlay){
  try{saved=Number(localStorage.getItem(browserSaveKey))}catch{}
 }
 return Number.isInteger(saved)&&saved>=0&&saved<maps.length?saved:0
}

function saveGarden(garden){
 const native=window.webkit?.messageHandlers?.save
 if(native)native.postMessage(garden)
 else if(browserPlay){
  try{localStorage.setItem(browserSaveKey,String(garden))}catch{}
 }
}

function start(l){
 if(tiles&&!window.tick)screenEl.animate([{opacity:.28},{opacity:1}],{duration:480});
 birth=-10;level=l;n=maps[l].length;tiles=maps[l].join('').split('').map(v=>v==='.'?null:v)
 pos=tiles.indexOf('S');end=tiles.indexOf('E');embers=tiles.flatMap((v,i)=>v==='F'?[i]:[])
 path=[pos];motion=null;advice=hover=-1;won=false;particles=[];zoom=5.75/(n+.5)
 $('panel').style.display='none';$('brand').textContent='EMBERFALL   /   0'+(l+1)+'   ·   08';$('title').textContent=names[l]
 build();saveGarden(l)
 statusText()
}
function left(){return embers.filter(i=>!path.includes(i)).length}
function statusText(msg){
 $('score').textContent=(embers.length-left())+' / '+embers.length
 $('tip').textContent=msg||(won?'The gate opens…':!neighbors(pos).some(valid)?'No path ahead  ·  Press Z to undo':!left()?'All flames gathered  ·  Reach the glowing gate':path.length===1?'Gather the flames, then enter the shrine':' ')
}
function hint(){
 if(won)return
 advice=solve()?.[1]??-1
 statusText(advice<0?'No route left  ·  Undo with Z and try again':'Follow the glowing stone')
}
function move(i){
 if(won||motion||!neighbors(pos).includes(i)||!valid(i)){if(i===end&&left())statusText('Gather all flames to open the gate');return}
 motion={from:pos,time:performance.now()};face=xy(i)[0]>xy(pos)[0]?1:-1;pos=i;path.push(i);advice=-1;won=i===end
 tone(220*2**([0,2,4,7,9][path.length%5]/12),.12)
 statusText()
}
function undo(){
 if(path.length>1){path.pop();pos=path.at(-1);motion=null;advice=-1;won=false;particles=[];tone(196,.1);statusText()}
}
let ac,muted=false
function tone(freq,vol=.09,delay=0,dur=1.6){
 if(!ac||muted)return
 let o=ac.createOscillator(),g=ac.createGain(),a=ac.currentTime+delay
 o.frequency.value=freq;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(vol,a+.025);g.gain.exponentialRampToValueAtTime(.0001,a+dur)
 o.connect(g);g.connect(ac.destination);o.start(a);o.stop(a+dur)
}
function music(){
 if(!ac){ac=new AudioContext();
 let buf=ac.createBuffer(2,ac.sampleRate*6,ac.sampleRate)
 for(let channel=0;channel<2;channel++){
 let data=buf.getChannelData(channel),b=0
 for(let i=0;i<data.length;i++){
 b=b*.969+(Math.random()-.5)*.006
 data[i]=b*(.76+.22*sin(PI*4*i/data.length+channel))
 }}
 let wind=ac.createBufferSource(),filter=ac.createBiquadFilter()
 wind.buffer=buf;wind.loop=true;filter.frequency.value=720;wind.connect(filter);filter.connect(ac.destination);wind.start()
 if(muted)ac.suspend();let index=0
 function phrase(){let a=[146.83,110,130.81,98][index++%4]
 ;[1,1.5,2,3,4,3,2.25].forEach((v,i)=>tone(a*v,i<2?.045:.023,i*.78,5))}
 phrase();setInterval(phrase,5460)}
}
function mute(){muted=!muted;$('sound').textContent=muted?'×':'♫';if(ac)muted?ac.suspend():ac.resume()}
function dialog(label,name,body,buttons){
 $('panel').innerHTML='<article><small>'+label+'</small><h1>'+name+'</h1><p>'+body+'</p>'+buttons+'</article>';$('panel').style.display='grid'
}
function help(){
 if(won)return
 dialog('EMBERFALL','Moonlit gardens','Gather every flame, then step through the shrine gate. Each stone falls away as you leave it.<br><br>Click a neighboring stone or use W ↗ D ↘ S ↙ A ↖. Arrow keys work the same way.<br><br>Z undo · R restart · H hint · M sound<br>⌃ ⌘ F full screen','<button onclick="resume()">Continue</button><button onclick="start(0)">First garden</button>')
}
function resume(){$('panel').style.display='none'}
function finish(){
 let last=level===7
 dialog('EMBERFALL  /  0'+(level+1),last?'Dawn returns':'Garden restored',last?'Eight gates shine across the valley. Your journey is complete.':names[level]+'  ·  '+(path.length-1)+' steps','<button onclick="start('+(last?0:level+1)+')">'+(last?'Play again':'Next garden →')+'</button><button onclick="start(level)">Replay</button>')
}
screenEl.onmousemove=e=>{hover=hit(e);screenEl.style.cursor=valid(hover)?'pointer':'default'}
screenEl.onclick=e=>move(hit(e))
window.addEventListener('pointerdown',music)
window.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey)return; e.preventDefault();
 music();let k=e.key.toLowerCase()
 if(e.repeat)return
 if($('panel').style.display==='grid'){if(k==='escape'&&!won)resume();if(k==='enter')$('panel').querySelector('button').click();return}
 if(k==='escape'||k==='?')help()
 if(k==='m')mute()
 if(k==='r')start(level)
 if(k==='z')undo()
 if(k==='h')hint()
 let i={w:-n,arrowup:-n,d:1,arrowright:1,s:n,arrowdown:n,a:-1,arrowleft:-1}[k]
 if(i)move(pos+i)
}
function testGame(){
 let results=[]
 for(let i=0;i<8;i++){start(i);let route=solve();if(!route){results.push('failed '+i);continue}
 for(let p of route.slice(1)){move(p);motion=null}
 results.push(won&&left()===0?path.length:'error')}
 start(0);return results
}
const ray=new T.Raycaster(),mouse=new T.Vector2()
function hit(e){
 mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(mouse,camera)
 return ray.intersectObjects(targets.filter(o=>neighbors(pos).includes(o.index)),false).find(a=>a.object.parent.visible)?.object.index??-1
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1680/innerWidth));renderer.setSize(innerWidth,innerHeight);target.setSize(screenEl.width,screenEl.height)
}
const burst=new T.InstancedMesh(leaf,bright,72)
burst.frustumCulled=false;scene.add(burst)
for(let i=0;i<72;i++)burst.setColorAt(i,i%3?gold:hot)
let birth=-5
function sparks(t){
 let d=t-birth
 burst.visible=d<1.24
 if(!burst.visible)return
 for(let j=0;j<72;j++){
 let a=j*2.4,r=(1-Math.exp(-d*3))*(1.1+.63*sin(j*87))
 dummy.position.set(r*cos(a),.3+d*(2.8+1.4*cos(j*49))-2.8*d*d,r*sin(a))
 dummy.rotation.set(t*3,a,t*4+a)
 let z=.036*(1.24-d);dummy.scale.set(z,z*2.6,z);dummy.updateMatrix();burst.setMatrixAt(j,dummy.matrix)
 }
 burst.instanceMatrix.needsUpdate=true
}
let frames=0,began=performance.now(),angle=.785
function frame(now){
 let t=now*.001,u=motion?(now-motion.time)/445:2
 if(motion&&u>=1&&!motion.hit){
 motion.hit=true;tone(92,.07,0,.4);tone(138,.035,.03,.35);if(embers.includes(pos)||won){birth=t;burst.position.copy(pads[pos].position)}
 let v=pads[pos].position
 wm.uniforms.wave.value.set(v.x,-v.z,t)
 if(embers.includes(pos)||won)(won?[440,554,659,880,1108]:[659,880,1108]).forEach((a,i)=>tone(a,.09,i*.1))
 }
 if(motion&&u>(won?3.5:1.04)){motion=null;if(won)finish()}
 let possible=neighbors(pos).filter(valid)
 portal.visible=!left()
 pads.forEach((p,i)=>{
 if(!p.mark)return
 let drop=i!==pos&&path.includes(i)
 p.visible=!drop||motion?.from===i
 p.position.y=drop?-u*u*1.25:i===pos&&u>=1&&u<1.6?-.07*sin((u-1)*5.23):0
 p.mark.visible=possible.includes(i)&&(advice<0||advice===i)
 p.mark.rotation.y=advice===i?.08*sin(t*4):0;p.mark.position.y=.018+.009*sin(t*4);p.mark.scale.setScalar(i===hover||i===advice?1.13+.06*sin(6*t):.85)
 if(p.fire){p.fire.visible=!path.includes(i)||i===pos&&u<1;p.fire.position.y=.69+.086*sin(i+t*3);p.fire.rotation.y=t*1.8}
 })
 hero.position.copy(pads[pos].position)
 if(motion&&u<1){let v=pads[motion.from].position;hero.position.lerp(v,1-u);hero.position.y=sin(u*PI)*.98}
 body.rotation.y=.78+face*.58+.08*sin(t*2);body.position.y=.045+.036*sin(3*t)
 scarf.forEach((v,i)=>{v.position.set(-.24-i*.075,.69+i*.014+.07*sin(5*t-i*.35),-.12-i*.024);v.rotation.z=.27*cos(5*t-i*.35)})
 sparks(t);drift(t)
 let intro=Math.max(0,1-(now-began)/3000)**3;let dist=(21.8+(n-5)*4.04)*Math.max(1,1.52/camera.aspect)*(1-intro*.28)
 angle=.785-.45*intro+.035*sin(t*.23)+mouse.x*.035
 camera.position.set(dist*.79*sin(angle),dist*(.613-intro*.27),dist*.79*cos(angle))
 camera.lookAt(-4*intro,-.11+mouse.y*.1+.6*intro,4*intro)
 wm.uniforms.clock.value=t
 post(t)
 frames++;window.stats=[frames,Math.round(frames*1000/(now-began)),renderer.info.render.calls,renderer.info.render.triangles].join(' ')
 requestAnimationFrame(frame)
}
const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
const fx=new T.ShaderMaterial({uniforms:{img:{value:target.texture}},vertexShader:`
varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`
uniform sampler2D img;varying vec2 v;
void main(){
 vec3 col=texture2D(img,v).rgb;
 float focus=smoothstep(.35,.68,length((v-.5)*vec2(.91,1.)));
 vec3 fog=vec3(0.),blur=vec3(0.);
 blur=textureLod(img,v,focus*3.3).rgb;
 fog=max(textureLod(img,v,4.).rgb-.46,0.)*.29+max(textureLod(img,v,5.).rgb-.31,0.)*.29;
 col=mix(col,blur,focus)+fog;
 col=col*1.14+vec3(-.011,-.01,-.007);
 col=max(col,vec3(.001));
 col=mix(vec3(dot(col,vec3(.22,.69,.09))),col,1.13);
 col=col*(1.+col*.28)/(1.+col*.62);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`})
quad.add(new T.Mesh(new T.PlaneGeometry(2,2),fx))
function post(){
 renderer.setRenderTarget(target);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(quad,lens)
}

Object.assign(window,{start,help,resume,mute,testGame})
window.onresize=resize;resize();landscape();fox()
start(loadGarden());frame(performance.now())
