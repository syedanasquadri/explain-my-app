import './fonts.css';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import steps from '../tours/shelf-login.json';

const $=s=>document.querySelector(s), still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const RED='#b42335',DEEP='#8f1526',WHITE='#f7ebe6',INK='#26070d',YEL='#ffc736',OK='#2fae7d';

/* ---------- renderer ---------- */
const R=new T.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene();scene.background=new T.Color(RED);
const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.5;
const cam=new T.PerspectiveCamera(24,1,.1,200);
const sun=new T.DirectionalLight('#fff1e6',2.05);sun.position.set(-7,15,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:45});sun.shadow.radius=5;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.ShadowMaterial({color:'#4a0611',opacity:.5}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);

/* ---------- helpers ---------- */
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.62,metalness:0,...o});
const M={white:mat(WHITE),blush:mat('#f6cfc8'),ink:mat(INK,{roughness:.4}),yel:mat(YEL,{roughness:.45}),deep:mat(DEEP),red:mat('#d23a4c')};
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const rb=(w,h,d,r=.1)=>new RoundedBoxGeometry(w,h,d,5,r);
const group=(x,y,z,ry=0)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);return g};
const ready=[];
function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  t.redo=()=>{x.clearRect(0,0,w,h);draw(x,w,h);t.needsUpdate=true};t.redo();ready.push(t);return t}
const face=(p,w,h,t,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));m.position.set(x,y,z);p.add(m);return m};
const font=(x,s,w=700,f='Gabarito Variable')=>x.font=`${w} ${s}px '${f}',system-ui,sans-serif`;
const rr=(x,a,b,w,h,r,c)=>{x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()};

/* Anything the drawn screens depend on. Set by the timeline, so going backwards works too. */
const S={screen:0,press:0,check:0,scan:0,row:0};

/* ---------- route on the floor ---------- */
function ribbon(pts,w=.34){const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],.012,p[1])),false,'catmullrom',.35),n=80,v=[],ix=[];
  for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n);v.push(p.x-t.z*w/2,.012,p.z+t.x*w/2,p.x+t.z*w/2,.012,p.z-t.x*w/2);if(i<n){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#981a2b',side:T.DoubleSide}));scene.add(m);
  return m}
ribbon([[-6,3.2],[-6.6,.8],[-5.2,-1.2],[-3.8,-2.2]]);ribbon([[-5.2,4.7],[-1.4,5.2],[1.4,3.8],[2.7,1]]);ribbon([[4.4,.8],[6.6,.4],[7.4,-1.6],[7.3,-3.4]]);

/* ---------- phone ---------- */
const phone=group(-6,0,3.8,.3);
add(phone,rb(3,.28,1.9,.13),M.white,0,.14,0);
const ph=new T.Group();ph.position.set(0,2.72,.1);ph.rotation.x=-.17;phone.add(ph);
add(ph,rb(2.5,5,.26,.12),M.ink);add(phone,rb(1.2,2.4,.3,.12),M.blush,0,1.3,-.62).rotation.x=.28;
const scrT=paint(580,1180,(x,w,h)=>{
  x.save();x.beginPath();x.roundRect(0,0,w,h,64);x.clip();x.fillStyle='#faf8f5';x.fillRect(0,0,w,h);rr(x,w/2-70,26,140,34,17,INK);
  if(S.screen<2){font(x,92);x.fillStyle=RED;x.fillText('Shelf',48,250);font(x,30,500);x.fillStyle='#8a8480';x.fillText('Your reading list',50,300);
    font(x,60);x.fillStyle='#1c1917';['Books you mean','to read, kept.'].forEach((t,i)=>x.fillText(t,48,450+i*68));
    font(x,30,400,'Atkinson Hyperlegible Next Variable');x.fillStyle='#8a8480';['Sign in to save books','and find them again','on any phone.'].forEach((t,i)=>x.fillText(t,50,600+i*42));
    rr(x,44,790,w-88,124,30,S.press>.5||S.screen==1?'#7d1323':RED);font(x,42);x.fillStyle='#fff';x.textAlign='center';x.fillText(S.screen==1?'Signing you in…':'Continue with Google',w/2,866);x.textAlign='left'}
  else{font(x,56);x.fillStyle='#1c1917';x.fillText('You’re signed in',48,190);rr(x,44,250,w-88,250,34,RED);font(x,46);x.fillStyle='#fff';x.fillText('Your books',84,345);font(x,30,400);x.fillText('3 waiting to be read',84,400);
    for(let i=0;i<3;i++){rr(x,44,540+i*172,w-88,148,30,'#f1e9e4');x.fillStyle=['#e7b9bd','#f0cf86','#d9a3a9'][i];x.beginPath();x.arc(122,614+i*172,42,0,7);x.fill();rr(x,194,588+i*172,230,20,10,'#cdbfb8');rr(x,194,622+i*172,150,18,9,'#e0d5cf')}}
  x.restore()});
face(ph,2.3,4.68,scrT,0,0,.136);
const tap=new T.Mesh(new T.RingGeometry(.3,.42,48),new T.MeshBasicMaterial({color:YEL,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));tap.position.set(0,-1.03,.16);ph.add(tap);

/* ---------- Google booth ---------- */
const booth=group(-3.7,0,-3.9,.2);
add(booth,rb(4.2,.24,2.8,.11),M.blush,0,.12,0);add(booth,rb(3.7,1.35,1.5,.14),M.white,0,.9,.35);add(booth,rb(3.95,.18,1.8,.08),M.ink,0,1.66,.38);
for(const x of[-1.75,1.75])add(booth,new T.CylinderGeometry(.08,.08,3.1,20),M.white,x,3,-.45);
for(let i=0;i<7;i++){const a=add(booth,rb(.585,.16,2.1,.07),i%2?M.white:M.red,(i-3)*.585,4.5,.25);a.rotation.x=.3}
add(booth,rb(4.2,.95,.22,.1),M.white,0,5.2,-.5);
face(booth,3.6,.8,paint(900,200,(x,w,h)=>{font(x,140);x.fillStyle=INK;x.textAlign='center';x.textBaseline='middle';x.fillText('Google',w/2,h/2+6)}),0,5.2,-.385);
const stamp=new T.Group();stamp.position.set(0,3.5,.5);booth.add(stamp);
add(stamp,rb(.8,.3,.8,.1),M.yel,0,-.45,0);add(stamp,new T.CylinderGeometry(.15,.2,.75,24),M.ink,0,.05,0);add(stamp,new T.SphereGeometry(.28,28,20),M.ink,0,.5,0);

/* ---------- server ---------- */
const srv=group(2.8,0,-1.1,0);
add(srv,rb(4.9,.26,3.4,.12),M.blush,0,.13,.35);add(srv,rb(4.4,5.1,2.1,.2),M.white,0,2.8,-.2);add(srv,rb(3.9,2.7,.16,.12),M.ink,0,3.72,.86);
for(let i=0;i<3;i++)add(srv,rb(1.05,.1,.1,.04),M.blush,-1.35,1.98-i*.26,.87);
add(srv,rb(3.5,.2,1.15,.08),M.yel,0,.86,1.3);
const slots=[.55,1.5].map(x=>add(srv,rb(.62,.5,.1,.05),M.ink,x,1.72,.83));
const chkT=paint(1040,700,(x,w,h)=>{const bad=S.check<0;font(x,62);x.fillStyle='#fff';x.textBaseline='alphabetic';x.fillText(bad?'Card rejected':S.check>=3?'Card accepted':'Checking the card',56,112);
  ['Signed by Google','Made for Shelf','Still in date'].forEach((t,i)=>{const y=236+i*156,on=S.check>i,no=bad&&i==0;x.fillStyle=no?'#ff7b88':on?'#5fe0ac':'#ffffff2e';x.beginPath();x.arc(96,y,42,0,7);x.fill();
    if(on||no){x.strokeStyle=INK;x.lineWidth=12;x.lineCap=x.lineJoin='round';x.beginPath();if(no){x.moveTo(80,y-16);x.lineTo(112,y+16);x.moveTo(112,y-16);x.lineTo(80,y+16)}else{x.moveTo(76,y+2);x.lineTo(91,y+17);x.lineTo(117,y-14)}x.stroke()}
    font(x,58,500);x.fillStyle=on||no?'#fff':'#ffffff8c';x.fillText(t,172,y+20)})});
face(srv,3.7,2.49,chkT,0,3.72,.95);
const beam=new T.Mesh(new T.BoxGeometry(2.3,.05,.05),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,toneMapped:false}));beam.position.set(0,2.9,1.62);srv.add(beam);

/* ---------- database ---------- */
const db=group(7.3,0,-4.6,-.16);
add(db,rb(4.1,.26,2.9,.12),M.blush,0,.13,.1);add(db,rb(3.6,4.9,2,.18),M.white,0,2.7,-.2);
const drawers=[];for(let r=0;r<4;r++)for(let c=0;c<2;c++){const d=new T.Group();d.position.set((c-.5)*1.66,4.4-r*1.13,.72);db.add(d);const m=mat('#f6cfc8');
  add(d,rb(1.54,1,.2,.07),m,0,0,.08);add(d,rb(1.3,.75,1.3,.05),M.ink,0,-.06,-.6);add(d,rb(.5,.13,.16,.05),M.ink,0,-.12,.24);d.m=m;drawers.push(d)}
const userD=drawers[4],sessD=drawers[7];
const plain=(w,h,t)=>{const g=new T.Group();add(g,rb(w,h,.08,.035),M.white);face(g,w*.96,h*.96,t,0,0,.045);scene.add(g);g.visible=false;return g};
const row=plain(1.5,1.06,paint(600,424,(x,w,h)=>{x.fillStyle='#e7b9bd';x.beginPath();x.arc(96,104,56,0,7);x.fill();font(x,64);x.fillStyle=INK;x.fillText('You',184,96);font(x,38,400);x.fillText('user in Shelf',184,146);
  [['googleId',250],['name',200],['id',90]].forEach(([k,l],i)=>{font(x,38,500);x.fillStyle='#7a4a51';x.fillText(k,40,238+i*64);rr(x,250,212+i*64,l,28,14,'#ecd9d5')})}));
const hash=plain(1.35,.72,paint(540,288,(x,w,h)=>{font(x,38,500);x.fillStyle='#7a4a51';x.fillText('Scrambled copy',36,82);font(x,76,700,'Atkinson Hyperlegible Mono Variable');x.fillStyle=INK;x.fillText('9f·c2·7a…',32,190);}));

/* ---------- the ID card ---------- */
function makeCard(fake){const g=new T.Group();add(g,rb(1.9,1.2,.09,.04),fake?mat('#cfc3c1'):M.yel);
  face(g,1.84,1.14,paint(920,570,(x,w,h)=>{rr(x,50,60,210,250,26,'#26070d22');x.fillStyle=INK;x.beginPath();x.arc(155,155,48,0,7);x.fill();x.beginPath();x.ellipse(155,290,76,64,0,Math.PI,0);x.fill();
    font(x,92);x.fillText('You',310,150);font(x,52,500);x.fillText(fake?'(or so it says)':'Card for: Shelf',312,220);rr(x,312,262,330,22,11,'#26070d3a');
    font(x,48,500);x.fillStyle=INK;x.fillText(fake?'Not signed':'Signed by',50,440);if(!fake)x.fillText('Google',50,500)}),0,0,.05);scene.add(g);g.visible=false;return g}
const card=makeCard(false),fake=makeCard(true);
const seal=new T.Group();add(seal,new T.CylinderGeometry(.25,.25,.07,40),M.red).rotation.x=Math.PI/2;
face(seal,.4,.4,paint(160,160,x=>{x.strokeStyle='#fff';x.lineWidth=20;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(38,84);x.lineTo(68,114);x.lineTo(122,50);x.stroke()}),0,0,.04);seal.position.set(.6,-.28,.08);card.add(seal);

/* ---------- keys ---------- */
function makeKey(m,s){const g=new T.Group(),k=new T.Group();k.scale.setScalar(s);g.add(k);add(k,new T.TorusGeometry(.3,.105,20,44),m,-.55,0,0);add(k,new T.CylinderGeometry(.085,.085,1.1,20),m,.22,0,0).rotation.z=Math.PI/2;
  add(k,rb(.13,.32,.13,.03),m,.66,-.17,0);add(k,rb(.13,.24,.13,.03),m,.43,-.13,0);scene.add(g);g.visible=false;return g}
const k1=makeKey(M.yel,.8),k2=makeKey(M.yel,1.12);

/* ---------- labels ---------- */
const tags=[];const tag=(text,cls,obj,off)=>{const e=document.createElement('span');e.className=cls;e.textContent=text;$('#tags').append(e);tags.push({e,obj,off:new T.Vector3(...off)})};
tag('Your phone','place',phone,[0,6,0]);tag('Shelf’s server','place',srv,[0,6.1,0]);tag('Database','place',db,[0,5.9,0]);
tag('ID token','thing',card,[0,1.02,0]);tag('Fake ID token','thing',fake,[0,1.02,0]);tag('15-minute key','thing',k1,[0,.72,0]);tag('30-day key','thing',k2,[0,1.45,0]);

/* ---------- camera ---------- */
const V={all:[.35,1.6,-.6,29.5,.74],phone:[-5.8,2.95,3.8,18.5,.3,.52],google:[-3.7,3.1,-3.3,19,.42,.5],send:[-1.6,2.6,.8,26,.6],server:[2.8,3.1,0,19,.4],db:[7.1,3,-4,18.5,.42],keys:[5,2.7,-2.2,24.5,.5],home:[-5.7,2.95,3.9,19,.3,.52]};
const C={x:V.all[0],y:V.all[1],z:V.all[2],d:V.all[3],el:V.all[4],az:.14},par={x:0,y:0};let W=1,H=1;

function aim(){const a=W/H,f=C.el>.7?Math.max(1,1.5/a):Math.max(1,(C.d>22?1.3:1)/a),o=new T.Vector3(C.az,C.el,1).normalize().applyAxisAngle(new T.Vector3(0,1,0),par.x*.09);o.y+=par.y*.05;cam.position.set(C.x,C.y,C.z).addScaledVector(o.normalize(),C.d*f);cam.lookAt(C.x,C.y,C.z);cam.setViewOffset(W,H,0,W>860?0:8,W,H)}

/* ---------- timeline: one for the story, one for the fake ---------- */
const at=(o,p,r=[0,0,0],v=true)=>{o.position.set(...p);o.rotation.set(...r);o.visible=v};
const tl=gsap.timeline({paused:true,defaults:{ease:'power2.inOut'}});
const view=(t,n,at,dur=1.5)=>{const v=V[n];t.to(C,{x:v[0],y:v[1],z:v[2],d:v[3],el:v[4],az:v[5]??.14,duration:dur,ease:'power3.inOut'},at)};
// Carry an object along a smooth arc through points.
const carry=(t,o,pts,dur,pos,ease='power2.inOut')=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),q={u:0};t.to(q,{u:1,duration:dur,ease,onUpdate(){c.getPoint(q.u,o.position)}},pos)};
const show=(t,o,pos)=>{t.set(o,{visible:true},pos);t.fromTo(o.scale,{x:.01,y:.01,z:.01},{x:1,y:1,z:1,duration:.55,ease:'back.out(1.9)'},pos)};
const hide=(t,o,pos)=>{t.to(o.scale,{x:.01,y:.01,z:.01,duration:.35,ease:'power2.in'},pos);t.set(o,{visible:false},pos==='<'?'>':pos+.35)};
const CT=[-3.5,2.42,-3],SV=[2.8,1.66,.72];
at(card,CT,[0,.22,0],false);at(k1,[3.35,1.75,-.2],[0,0,0],false);at(k2,[4.3,1.75,-.2],[0,0,0],false);seal.scale.setScalar(.001);
let t0;const step=i=>{tl.addLabel('s'+i,'+=.05');t0=tl.labels['s'+i]},end=i=>tl.addLabel('e'+i,tl.duration()+.1);
tl.addLabel('e0',0);
// 1 tap
step(1);view(tl,'phone',t0);tl.fromTo(tap.scale,{x:.4,y:.4},{x:1,y:1,duration:.35},t0+1.25).to(tap.material,{opacity:1,duration:.2},t0+1.25).to(S,{press:1,duration:.1,ease:'none'},t0+1.55)
 .to(ph.position,{z:.02,duration:.12,yoyo:true,repeat:1},t0+1.5).to(tap.scale,{x:2.6,y:2.6,duration:.7,ease:'power2.out'},t0+1.62).to(tap.material,{opacity:0,duration:.6},t0+1.7).set(S,{screen:1},t0+1.9);end(1);
// 2 Google signs the card
step(2);view(tl,'google',t0);show(tl,card,t0+1.1);tl.to(card.rotation,{x:-1.12,duration:.5},t0+1.7).to(card.position,{y:1.98,duration:.5},t0+1.7)
 .to(stamp.position,{y:2.72,duration:.28,ease:'power4.in'},t0+2.3).to(seal.scale,{x:1,y:1,z:1,duration:.02},t0+2.56).to(booth.scale,{y:.985,duration:.07,yoyo:true,repeat:1},t0+2.56).to(stamp.position,{y:3.5,duration:.55,ease:'back.out(1.6)'},t0+2.75)
   .to(card.position,{y:2.75,z:-2,duration:.7},t0+3.05).to(card.rotation,{x:-.1,duration:.7},t0+3.05);end(2);
// 3 Google -> phone -> server
step(3);view(tl,'send',t0,1.2);carry(tl,card,[[-3.5,2.75,-2],[-5,4.4,1.4],[-5.1,3,5]],1.25,t0+.5);tl.to(card.rotation,{y:.34,duration:1.2},t0+.5);
carry(tl,card,[[-5.1,3,5],[-2,4,4.8],[1,2.9,3.4],SV],1.7,t0+2.05);tl.to(card.rotation,{y:0,x:-.12,duration:1.5},t0+2.1);view(tl,'server',t0+2.5,1.5);end(3);
// 4 check
const scan=(t,p)=>{t.to(beam.material,{opacity:1,duration:.15},p).fromTo(beam.position,{y:2.35},{y:1.15,duration:.75,yoyo:true,repeat:1,ease:'sine.inOut'},p).to(beam.material,{opacity:0,duration:.15},p+1.5)};
step(4);view(tl,'server',t0,.6);scan(tl,t0+.2);[1,2,3].forEach((n,i)=>tl.set(S,{check:n},t0+.85+i*.6));tl.to(card.position,{y:1.86,duration:.22,yoyo:true,repeat:1},t0+2.1);end(4);
// 5 look up
step(5);view(tl,'db',t0+.1,1.5);hide(tl,card,t0+.1);[0,3,6,1,4].forEach((n,i)=>{const d=drawers[n];tl.to(d.position,{z:.86,duration:.14},t0+1.35+i*.17);if(d!==userD)tl.to(d.position,{z:.72,duration:.2},t0+1.5+i*.17)});
tl.to(userD.position,{z:1.75,duration:.6,ease:'back.out(1.3)'},t0+2.25).to(userD.m.color,{...new T.Color(YEL),duration:.3},t0+2.15);
{const p=db.localToWorld(new T.Vector3(-.83,2.3,1.5));at(row,[p.x,p.y,p.z],[0,-.16,0],false);tl.set(row,{visible:true},t0+2.5).fromTo(row.scale,{x:.6,y:.6,z:.6},{x:1.18,y:1.18,z:1.18,duration:.6,ease:'back.out(1.5)'},t0+2.5).to(row.position,{y:p.y+1.15,z:p.z+.35,duration:.6,ease:'power3.out'},t0+2.5)}end(5);
// 6 keys
step(6);view(tl,'server',t0,1.4);[[k1,-.95,[2.05,2.15,1.75]],[k2,1,[3.95,2.15,1.75]]].forEach(([k,,to],i)=>{const p=t0+1.2+i*.65;show(tl,k,p);tl.to(k.position,{x:to[0],y:to[1],z:to[2],duration:.8,ease:'power3.out'},p).to(k.rotation,{y:Math.PI*2,duration:.9,ease:'power2.out'},p)});
{const p=db.localToWorld(new T.Vector3(.83,1.1,1.6));at(hash,[4,2.1,1.7],[0,0,0],false);view(tl,'keys',t0+2.7,1.3);show(tl,hash,t0+2.8);tl.to(sessD.position,{z:1.6,duration:.45},t0+3.3).to(sessD.m.color,{...new T.Color(YEL),duration:.3},t0+3.3);
 carry(tl,hash,[[4,2.1,1.7],[6,3.6,.8],[p.x,p.y+1.2,p.z]],1.2,t0+3.35);tl.to(hash.scale,{x:1.2,y:1.2,z:1.2,duration:.5},t0+4.3)}end(6);
// 7 home
step(7);view(tl,'send',t0,1.1);hide(tl,hash,t0+.1);hide(tl,row,t0+.1);tl.to([userD.position,sessD.position],{z:.72,duration:.4},t0+.2);
[[k1,[2.05,2.15,1.75],[-5.9,3.7,5.1]],[k2,[3.95,2.15,1.75],[-5.2,2.6,5.2]]].forEach(([k,a,b],i)=>carry(tl,k,[a,[0,4+i*.4,4],[-2.8,4.3,5.6],b],1.9,t0+.5+i*.2));view(tl,'home',t0+1.4,1.4);tl.set(S,{screen:2},t0+3.2);
tl.to([k1.scale,k2.scale],{x:.01,y:.01,z:.01,duration:.5,ease:'power2.in',stagger:.1},t0+2.75).to([k1.position,k2.position],{x:-5.8,y:2.7,z:4.2,duration:.5,ease:'power2.in',stagger:.1},t0+2.75).set([k1,k2],{visible:false},t0+3.4)
 .to(ph.scale,{x:1.04,y:1.04,duration:.16,yoyo:true,repeat:1},t0+3.25);end(7);

const fk=gsap.timeline({paused:true});at(fake,[-1.6,2.8,3.4],[-.12,0,0],false);
view(fk,'server',0,.5);show(fk,fake,.1);carry(fk,fake,[[-1.6,2.8,3.4],[.8,2.9,2.8],SV],1,.35);scan(fk,1.5);fk.set(S,{check:-1},2.35)
 .to(fake.position,{x:.35,y:1.75,z:2.5,duration:.6,ease:'back.out(1.6)'},3.15).to(fake.rotation,{z:.2,y:.25,duration:.6,ease:'back.out(1.6)'},3.15);

/* ---------- player ---------- */
let auto=false,wait,cur=0,mode='',dirty=true,move;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const paintCode=s=>s.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:const|let|await|async|return|throw|new|try|catch|if|else)\b)/).map((t,i)=>i%2?`<span class="${/^["']/.test(t)?'s':'k'}">${esc(t)}</span>`:esc(t)).join('');
const codeBlock=s=>`<p class="file">${esc(s.file)}</p><pre tabindex="0"><code>${s.code.map(b=>b.map(([n,t])=>`<span class="l${s.mark.includes(n)?' hit':''}" data-n="${n}"><i>${paintCode(t)||' '}</i></span>`).join('')).join('<span class="gap">…</span>')}</code></pre>`;
const intro=$('#body').innerHTML+`<ol id="toc">${steps.map((s,i)=>`<li><button data-go="${i+1}"><span>${s.title}</span><small>${s.where}</small></button></li>`).join('')}</ol>`;
function panel(){const b=$('#body'),s=steps[cur-1];
  b.innerHTML=!s?intro:mode=='fake'?`<p class="where">On the server</p><h2>The fake card is stopped</h2><p>It has your name on it, but Google never signed it. The server refuses it and sends back error 401, which means “I don’t know who you are”.</p>${codeBlock({...s,mark:[32]})}<button id="fake">Try the real card</button>`
   :`<p class="where">Step ${cur} of ${steps.length}, ${s.where[0].toLowerCase()+s.where.slice(1)}</p><h2>${s.title}</h2><p>${s.text}</p>${s.fake?'<button id="fake">Try a fake card</button>':''}${s.word?`<p class="word"><b>${s.word[0]}</b>${s.word[1]}</p>`:''}${codeBlock(s)}${s.without?`<p><b>Without this step:</b> ${s.without}</p>`:''}${cur==steps.length?'<p><a href="https://syedanasquadri.github.io/Beyond-Vibe-Coding/docs/curriculum/system-design-and-architecture/project-structure-auth-and-adrs" target="_blank" rel="noopener">Read the lesson on login</a></p><p class="small">Shelf is a made-up app. The keys, cards and codes in the scene are examples, not real ones.</p>':''}`;
  b.scrollTop=0;if(innerWidth<=860)scrollTo(0,0);$('#back').disabled=!cur;$('#play').textContent=auto?'Pause':'Play';$('#play').setAttribute('aria-label',auto?'Pause the tour':'Play the whole tour');b.querySelectorAll('[data-go]').forEach(x=>x.onclick=()=>{stop();go(+x.dataset.go)});$('#next').textContent=!cur?'Start':cur==steps.length?'Watch again':'Next';
  [...$('#bar').children].forEach((x,i)=>{x.className=i<cur?'on':'';x.setAttribute('aria-current',i+1==cur?'step':'false')});const f=$('#fake');if(f)f.onclick=()=>mode=='fake'?real():tryFake()}
function clearFake(){if(mode=='fake'){fk.pause(0,false);fake.visible=false;S.check=0;mode=''}}
function go(n){const was=mode;clearFake();move?.kill();const prev=cur;cur=n;panel();if(was)tl.seek('e'+Math.min(prev,n),false);
  if(still){tl.seek('e'+n,false);dirty=true;return}
  if(n==prev+1){tl.seek('e'+prev,false);move=tl.tweenTo('e'+n)}else move=tl.tweenTo('e'+n,{duration:n?1.1:1.2,ease:'power2.inOut'})}
const stop=()=>{auto=false;wait?.kill()};
function queue(){wait?.kill();if(!auto)return;if(cur==steps.length){stop();panel();return}
  const s=steps[cur-1],words=s?(s.text+(s.word?.join(' ')||'')+(s.without||'')).split(/\s+/).length:0;
  wait=gsap.delayedCall((move?.isActive()?move.duration():0)+(s?2+words*.3:.1),()=>{go(cur+1);queue()})}
function tryFake(){stop();move?.kill();tl.seek('e3',false);tl.pause();card.visible=false;mode='fake';panel();still?fk.seek(fk.duration(),false):fk.play(0);dirty=true}
function real(){clearFake();tl.seek('e3',false);cur=3;go(4)}
$('#play').onclick=()=>{if(auto){stop();panel();return}auto=true;if(mode||cur==steps.length)go(0);panel();queue()};
$('#next').onclick=()=>{stop();go(cur==steps.length?0:cur+1)};$('#back').onclick=()=>{stop();go(cur-1)};
$('#bar').innerHTML=steps.map((s,i)=>`<button aria-label="Step ${i+1}: ${s.title}" title="${s.title}"></button>`).join('');[...$('#bar').children].forEach((b,i)=>b.onclick=()=>{stop();go(i+1)});
addEventListener('keydown',e=>{if(e.target.closest('pre'))return;if(/Arrow(Left|Right)/.test(e.key))stop();if(e.key=='ArrowRight'&&cur<steps.length)go(cur+1);if(e.key=='ArrowLeft'&&cur)go(cur-1)});

/* ---------- draw only when something moved ---------- */
let last='';const p=new T.Vector3();
function frame(){const k=[S.screen,S.press>.5,S.check].join();if(k!==last){last=k;scrT.redo();chkT.redo();dirty=true}
  if(!(dirty||move?.isActive()||fk.isActive()||gsap.isTweening(par)))return;dirty=false;aim();R.render(scene,cam);
  for(const t of tags){const v=t.obj.visible&&t.obj.scale.x>.5;t.obj.getWorldPosition(p).add(t.off).project(cam);const x=(p.x*.5+.5)*W,y=(-p.y*.5+.5)*H;
    const place=t.e.className=='place',off=x<-40||x>W+40||y<0||y>H;t.e.style.opacity=v&&!off?1:0;const w=t.e.offsetWidth/2+8;t.e.style.transform=`translate(${Math.max(w,Math.min(W-w,x))}px,${Math.max(18,y)}px) translate(-50%,-50%)`;if(place)t.e.style.zIndex=0;else t.e.style.zIndex=1}}
gsap.ticker.add(frame);
const size=new ResizeObserver(()=>{W=$('#stage').clientWidth;H=$('#stage').clientHeight;if(!W||!H)return;R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true});size.observe($('#stage'));
if(!still&&matchMedia('(hover:hover)').matches)$('#stage').addEventListener('pointermove',e=>gsap.to(par,{x:e.offsetX/W*2-1,y:e.offsetY/H*2-1,duration:.9,overwrite:true,onUpdate(){dirty=true}}));
document.fonts.load("700 40px 'Gabarito Variable'").then(()=>Promise.all([document.fonts.load("400 40px 'Atkinson Hyperlegible Next Variable'"),document.fonts.load("700 40px 'Atkinson Hyperlegible Mono Variable'")])).then(()=>{ready.forEach(t=>t.redo());dirty=true});
panel();
self.__tour={go,tryFake,real,tl,fk,seek(n){move?.kill();tl.seek('e'+n,false);cur=n;panel();dirty=true}};
