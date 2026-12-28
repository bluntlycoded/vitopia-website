import{$ as e,B as t,Et as n,Ht as r,I as i,Jt as a,Mt as o,Ot as s,P as c,Q as l,T as u,Vt as d,Y as f,Z as p,an as m,b as h,ct as g,en as _,h as ee,ht as v,in as te,l as y,lt as ne,p as b,r as re,tn as x,tt as S,wt as ie,xt as ae}from"./three.module-K993r51_.js";import{t as C}from"./gsap-BC-tJYOx.js";import{t as w}from"./picture-CXb4cRtQ.js";import{n as oe}from"./index-BGBWFTcG.js";var se=new Set([`pA_2k`,`pB_2k`,`hero_dancer`,`m1`,`m2`]),ce=async e=>{if(typeof document<`u`)return new x().loadAsync(`/art/${e}.webp`);let t=new _(await w(e,{small:se.has(e),imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`}));return t.flipY=!1,t.needsUpdate=!0,t},T=2576,E=1061,le=35,ue=Math.tan(le/2*Math.PI/180),D=e=>e-T/2,O=e=>E/2-e,de=[`sports`,`stage`,`vasudaikam`],et={home:{home:!0,mix:0,cast:1},sports:{cx:520,cy:800,w:1e3,ph:620,px:640,mix:1,cast:0},stage:{cx:1215,cy:790,w:1130,ph:640,px:1290,mix:1,cast:0},vasudaikam:{cx:1960,cy:780,w:1130,ph:660,px:1985,mix:1,cast:0},passes:{cx:1130,cy:800,w:1180,ph:640,px:1285,mix:0,cast:1},merch:{cx:1130,cy:800,w:1180,ph:640,px:1285,mix:0,cast:1},contact:{cx:1288,cy:420,w:1700,ph:800,px:1288,mix:1,cast:0}},tt=[{key:`ball`,box:[759,594.2,1057,1060.9],z:.07,sway:5,bob:9,sp:1},{key:`girl`,box:[1106.9,627.7,1465.3,1060.9],z:.12,sway:3,bob:4,sp:.7},{key:`dancer`,box:[1470,364.2,1977,1060.9],z:.09,sway:5,bob:8,sp:.85}],nt=[450,1288,2090],k=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,rt=`
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB, tM1, tM2;
uniform float uMix, uT, uBeat, uAmp, uEnergy;
uniform vec2 uPar;
uniform vec3 uLift;
const float PI = 3.14159265;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
float cone(vec2 p, vec2 o, float ang, float spread, float len){
  vec2 d = rot(p - o, -ang);            // d.x runs along the beam
  if (d.x < 0.) return 0.;
  float w = 2. + d.x * spread;
  return (1. - smoothstep(w * .25, w, abs(d.y))) * exp(-d.x / len);
}
// A hovered zone swells towards the viewer from its own patch of ground; near things move more than far ones
vec2 forward(vec2 uv){
  vec2 p = vec2(uv.x * 2576., (1. - uv.y) * 1061.);
  float a = smoothstep(760., 960., p.x), b = smoothstep(1620., 1820., p.x);
  vec3 w = vec3(1. - a, a * (1. - b), b) * uLift * smoothstep(130., 430., p.y);
  float s = .055 + .05 * texture2D(tM2, uv).r;
  p -= s * (w.x * (p - vec2(450., 1061.)) + w.y * (p - vec2(1288., 1061.)) + w.z * (p - vec2(2090., 1061.)));
  return vec2(p.x / 2576., 1. - p.y / 1061.);
}
void main(){
  vec2 base = forward(vUv);
  float dep = texture2D(tM2, base).r;
  vec2 uv = base - uPar * (dep - .25);
  vec3 m = texture2D(tM1, uv).rgb;      // wind, beat, phase
  vec3 n = texture2D(tM2, uv).rgb;      // depth, lights, cloth
  float ph = m.b * 2. * PI, b = uBeat * PI;
  vec2 d = vec2(0.);
  d.x += m.r * (sin(uT * 1.05 + ph) * 5.5 + sin(uT * 2.3 + ph * 2.) * 2.);
  d.y += m.r * sin(uT * 1.5 + ph * 1.5) * 2.4;
  d.y -= m.g * abs(sin(b + ph)) * 8. * uAmp;
  d.x += m.g * sin(b + ph) * 5.5 * uAmp;
  d.y += n.b * sin(uv.x * 260. - uT * 6.) * 4.5;
  uv -= vec2(d.x, -d.y) / vec2(2576., 1061.);
  vec3 col = mix(texture2D(tB, uv).rgb, texture2D(tA, uv).rgb, uMix);
  vec2 p = vec2(uv.x * 2576., (1. - uv.y) * 1061.);
  float sky = 1. - smoothstep(.015, .07, dep);

  // bulbs, lanterns and lamps
  float tw = .5 + .5 * sin(uT * 2.1 + p.x * .11) * sin(uT * 1.3 + p.y * .17 + p.x * .02);
  col += vec3(1., .72, .32) * n.g * (.10 + .55 * tw);

  // searchlights from the two towers, and lasers from the stage roof
  float s = sin(uT * .33), c2 = cos(uT * .27);
  vec2 L = vec2(690., 362.), Q = vec2(1978., 358.);
  vec3 beam = vec3(.45, .85, 1.) * .42 * (cone(p, L, -1.95 + s * .12, .17, 330.) + cone(p, L, -1.12 - c2 * .12, .17, 330.)
            + cone(p, Q, -2.02 + c2 * .12, .17, 330.) + cone(p, Q, -1.18 - s * .12, .17, 330.));
  vec3 las = vec3(0.);
  for (int i = 0; i < 4; i++){
    float f = float(i), a = sin(uT * .5 + f * 1.7) * .07;
    las += mix(vec3(.6, .95, 1.), vec3(1., .65, .9), fract(f * .5)) * (cone(p, vec2(1140. + f * 18., 588.), -2.42 + f * .20 + a, .011, 900.)
         + cone(p, vec2(1436. - f * 18., 588.), -.72 - f * .20 - a, .011, 900.));
  }
  col += beam * sky + las * (sky * .5 + .18) * (.7 + .6 * uEnergy) * step(p.y, 590.);

  // stage spots
  vec3 spots = vec3(0.);
  for (int i = 0; i < 6; i++){
    float f = float(i), a = PI * .5 + (2.5 - f) * -.13 + sin(uT * .9 + f * 1.3) * .22;
    vec3 hue = .55 + .45 * cos(6.283 * (vec3(0., .33, .62) + f * .17 + uT * .05));
    spots += hue * cone(p, vec2(1125. + f * 65., 642.), a, .20, 190.);
  }
  col += spots * (.16 + .34 * uEnergy) * smoothstep(1060., 1110., p.x) * (1. - smoothstep(1470., 1520., p.x));

  gl_FragColor = vec4(col, 1.);
}`,it=`
varying vec2 vUv; uniform float uT, uBeat, uSway, uBob, uSp;
void main(){
  vUv = uv; vec3 p = position; float h = uv.y;
  p.x += pow(h, 1.6) * sin(uT * uSp + h * .9) * uSway;
  p.y += h * (sin(uT * uSp * 1.7) * .35 + abs(sin(uBeat * 3.14159)) * .65) * uBob;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,at=`
varying vec2 vUv; uniform sampler2D tex; uniform float uO, uT; uniform vec2 uPx;
void main(){
  vec4 c = texture2D(tex, vUv);
  float a1 = texture2D(tex, vUv + uPx * vec2(-5., 5.)).a, a2 = texture2D(tex, vUv + uPx * vec2(5., 5.)).a;
  vec3 rim = vec3(1., .78, .45) * (1. - a1) + vec3(1., .45, .75) * (1. - a2);
  c.rgb += rim * (.16 + .10 * sin(uT * 1.4)) * c.a;
  gl_FragColor = vec4(c.rgb, c.a * uO);
}`,ot=`
varying vec2 vUv; uniform float uT, uO;
void main(){
  vec2 q = vUv * 2. - 1.; float r = length(q); if (r > 1.) discard;
  vec3 n = vec3(q, sqrt(max(0., 1. - r * r)));
  float ti = .42; vec3 s = vec3(n.x * cos(ti) - n.y * sin(ti), n.x * sin(ti) + n.y * cos(ti), n.z);
  float a = uT * 3.; s = vec3(s.x * cos(a) + s.z * sin(a), s.y, -s.x * sin(a) + s.z * cos(a));
  float l = min(abs(s.x), min(abs(s.y), abs(abs(s.z) - .42 - s.y * s.y * .35)));
  float seam = 1. - smoothstep(.022, .045, l);
  float li = dot(n, normalize(vec3(-.45, .65, .6)));
  vec3 c = mix(vec3(.68, .27, .10), vec3(.93, .47, .15), smoothstep(.05, .45, li));
  c = mix(c, vec3(1., .68, .32), smoothstep(.82, .96, li));
  c = mix(c, vec3(.17, .07, .09), max(seam, smoothstep(.90, .94, r)));
  gl_FragColor = vec4(c, uO * (1. - smoothstep(.97, 1., r)));
}`;function st(){let e=new c,t=e=>new ee().setHex(e,S),n=e=>new v({color:t(e),transparent:!0}),i=n(8163261),s=n(4541816),l=new ne({color:t(8120831),transparent:!0}),u=new ne({color:t(1709360),side:1,transparent:!0}),d=(t,n,r,i=1.1)=>[n,u].map((n,a)=>{let o=new g(t,n);return o.position.set(...r),a&&o.scale.setScalar(i),e.add(o),o}),f=new a(20,28,18);f.scale(1.25,.62,1),d(f,i,[0,0,0],1.12),d(new a(8,20,14),l,[0,-7,17],1.18);let p=[];for(let[t,n]of[[-1,1],[1,1],[-1,-1],[1,-1]]){let a=new m(t*42,8,n*26).normalize(),l=new o().setFromUnitVectors(new m(0,1,0),a);d(new h(2.6,3.8,46,10),i,[t*34,5,n*21],1.18).forEach(e=>e.quaternion.copy(l)),d(new h(5,5,12,14),s,[t*54,11,n*33],1.16);let u=new g(new b(27,40),new r({transparent:!0,depthWrite:!1,side:2,vertexShader:k,fragmentShader:`varying vec2 vUv; void main(){ vec2 q = vUv*2.-1.; float r = length(q), a = atan(q.y,q.x); float b = .16 + .34*pow(abs(cos(a)),14.) + .5*smoothstep(.9,.97,r)*(1.-smoothstep(.98,1.,r)); gl_FragColor = vec4(.82,.93,1.,b); }`}));u.rotation.x=-Math.PI/2;let f=new c;f.position.set(t*54,19,n*33),f.add(u),e.add(f),p.push(f)}for(let e of[-1,1])d(new h(1.5,1.5,24,8),s,[e*11,-19,4],1.3);return e.userData.rotors=p,e}function ct(e,t,n){let i=e,a=()=>(i=i*16807%0x7fffffff)/0x7fffffff,o=[];for(let e=0;o.length<11&&e<4e3;e++){let r=new m((a()*2-1)*t,(a()*2-1)*n,(a()*2-1)*t*.6);(e>600||o.every(e=>e.distanceTo(r)>t*.45))&&o.push(r)}let l=new c,u=[];o.forEach((e,t)=>o.map((t,n)=>[e.distanceTo(t),n]).sort((e,t)=>e[0]-t[0]).slice(1,4).forEach(([,n])=>{n>t&&u.push(e,o[n])}));let d=new p(new y().setFromPoints(u),new f({color:new ee().setHex(0xd4eeff,S),dashSize:5,gapSize:5,transparent:!0,opacity:.75,depthWrite:!1}));d.computeLineDistances();let h=new r({transparent:!0,depthWrite:!1,blending:2,uniforms:{uT:{value:0},uO:{value:1},uS:{value:1}},vertexShader:`varying float vA; uniform float uT, uS; void main(){ vA = .75 + .25*sin(uT*3. + position.x); gl_PointSize = 26.*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying float vA; uniform float uO; void main(){ float r = length(gl_PointCoord - .5) * 2.; float g = exp(-r*r*5.)*.7 + 1. - smoothstep(.2, .34, r); gl_FragColor = vec4(vec3(.78,.93,1.), g*vA*uO); }`});return l.add(d,new s(new y().setFromPoints(o),h)),l.userData={lines:d,pm:h},l}async function A(a,{onFrame:o,reduced:s,getAudio:c,calm:f=Promise.resolve(),env:p}){let h=p.phone,_=new re({canvas:a,antialias:!h,powerPreference:`high-performance`});_.outputColorSpace=S;let v=p.small||_.capabilities.maxTextureSize<4096,y=Math.min(p.dpr||1,p.weak?1:v?1.6:2);_.setPixelRatio(y);let b=new d,x=new ie(le,1,5,8e3),w=async(t,n=!0)=>{let r=await ce(t);return r.colorSpace=``,r.generateMipmaps=n,r.anisotropy=4,r.minFilter=n?e:l,r},se=async e=>{try{await e.image.decode?.()}catch{}_.initTexture(e),await new Promise(e=>setTimeout(e,16))},A=v?`_2k`:``,[j,lt,ut,...M]=await Promise.all([w(`pB${A}`),w(`m1`,!1),w(`m2`,!1),...tt.map(e=>w(`hero_${e.key}`))]),N={tA:{value:j},tB:{value:j},tM1:{value:lt},tM2:{value:ut},uMix:{value:0},uT:{value:0},uBeat:{value:0},uAmp:{value:1},uEnergy:{value:0},uLift:{value:new m},uPar:{value:new te}},P={transparent:!0,depthWrite:!1,depthTest:!1},dt=new g(new n(T,E),new r({...P,transparent:!1,uniforms:N,vertexShader:k,fragmentShader:rt}));dt.renderOrder=0,b.add(dt);let en=f.then(()=>w(`pA${A}`)).then(async e=>{await se(e),N.tA.value=e}),F={x:0,y:0,d:1600},tn=[],I=(e,t,n,r)=>{let i={obj:e,x:t,y:n,zf:r,s:e.scale.x,hx:0,hy:0};return e.userData.p=i,tn.push(i),b.add(e),e},nn=()=>tn.forEach(e=>{let t=1-e.zf;e.hx=F.x+(D(e.x)-F.x)*t,e.hy=F.y+(O(e.y)-F.y)*t,e.obj.position.set(e.hx,e.hy,e.zf*F.d),e.obj.scale.setScalar(e.s*t)}),L=tt.map((e,t)=>{let[i,a,o,c]=e.box,l=M[t].image,u={tex:{value:M[t]},uT:N.uT,uBeat:{value:0},uSway:{value:s?0:e.sway},uBob:{value:s?0:e.bob},uSp:{value:e.sp},uO:{value:1},uPx:{value:new te(1/l.width,1/l.height)}},d=new g(new n(o-i,c-a,10,24),new r({...P,uniforms:u,vertexShader:it,fragmentShader:at}));return d.renderOrder=20+t,I(d,(i+o)/2,(a+c)/2,e.z),{...e,mesh:d,u}}),rn={uT:{value:0},uO:{value:1}},R=new g(new n(88,88),new r({...P,uniforms:rn,vertexShader:k,fragmentShader:ot}));R.renderOrder=24,L[0].mesh.add(R),b.add(new i(0xf2f6ff,4153216,2.4));let an=new u(0xfff0d8,2.2);an.position.set(-1,2,3),b.add(an);let on=[[506,262,.05,1.02,0],[2148,276,.06,.98,2.4]].map(([e,t,n,r,i])=>{let a=st();return a.scale.setScalar(r),a.traverse(e=>{e.renderOrder=6}),I(a,e,t,n),a.userData.o=i,a}),sn=[[815,238,112,62,7],[1822,236,130,66,23]].map(([e,t,n,r,i])=>{let a=ct(i,n,r);return a.traverse(e=>{e.renderOrder=4}),I(a,e,t,.02)}),z=s?0:v?70:200,cn=[],ln=e=>e.map(e=>new ee().setHex(e,S)),un=ln([0xff5fa2,0xffb534,5822093,6280436,0xff7a3c,0xffe27a]),dn=ln([0xffa21f,0xffc13d,0xff7a1c]),er=[10,30].map(e=>{let r=new t(new n(9,15),new ne({side:2,transparent:!0,depthWrite:!1}),Math.max(1,z/2));return r.renderOrder=e,r.frustumCulled=!1,r.visible=z>0,b.add(r),r});for(let e=0;e<z;e++){let t=e%2;cn.push({m:er[t],i:e>>1,x:Math.random()*T,y:Math.random()*E,z:t?.13+Math.random()*.2:Math.random()*.06,v:26+Math.random()*40,r:Math.random()*6,rs:1+Math.random()*3,s:.5+Math.random()*.6})}let tr=e=>{cn.forEach((t,n)=>t.m.setColorAt(t.i,e[n%e.length])),er.forEach(e=>{e.instanceColor&&(e.instanceColor.needsUpdate=!0)})};tr(un);let B={cx:T/2,cy:E/2,h:900,mix:0,cast:1,pan:0},V=`home`,H=1,U=1,W=2.4,nr=()=>{};function rr(e){let t=et[e],n=W>1.15,r=Math.min(1035,2524/W),i=t.home?r:Math.min(n?t.w/W:t.ph,r),a=i*W,o=t.home?T/2:n?t.cx:t.px,s=t.home?E:t.cy;return o=Math.min(2550-a/2,Math.max(26+a/2,o)),s=Math.min(1053-i/2,Math.max(i/2+4,s)),{cx:o,cy:s,h:i,mix:t.mix,cast:t.cast}}function G(){let e=p.size();H=Math.max(1,e.w),U=Math.max(1,e.h),W=H/U,_.setSize(H,U,!1),x.aspect=W,x.updateProjectionMatrix();let t=rr(`home`);F.x=D(t.cx),F.y=O(t.cy),F.d=t.h/2/ue,nn(),C.isTweening(B)||Object.assign(B,rr(V)),sn.forEach(e=>{e.userData.pm.uniforms.uS.value=y*Math.min(1,H/1500+.25)});let n=U/t.h;nr({k:n,x:e=>(e-t.cx+t.h*W/2)*n,y:e=>(e-t.cy+t.h/2)*n,wide:W>1.15})}let K={x:0,y:0,sx:0,sy:0},ir=null;p.onPointer((e,t)=>{K.x=e,K.y=t});function ar(e){if(e===ir)return;ir=e;let t=t=>+(de[t]===e);C.to(N.uLift.value,{x:t(0),y:t(1),z:t(2),duration:s?0:.6,ease:`power3.out`,overwrite:!0})}let q=new m,or=(e,t,n)=>{let r=e<860?0:e<1720?1:2,i=n?1:1+.08*N.uLift.value.getComponent(r);return e=nt[r]+(e-nt[r])*i,t=E+(t-E)*i,q.set(D(e),O(t),0).project(x),[(q.x+1)/2*H,(1-q.y)/2*U]},sr=()=>(R.getWorldPosition(q).project(x),[(q.x+1)/2*H,(1-q.y)/2*U,88*R.parent.scale.x*U/(2*ue*(x.position.z-R.parent.position.z))]),cr=e=>oe(B.cx+B.pan,B.h*W,e),lr=e=>{if(V!==`home`)return;let t=Math.max(0,(2524-B.h*W)/2);B.pan=Math.max(-t,Math.min(t,B.pan-e*B.h/U))},J=performance.now(),Y=0,X=0,ur=!0,dr=!1,Z=0,ei=0,Q=0,$=new ae;function ti(e){if(requestAnimationFrame(ti),!ur||dr||p.hidden()){J=e,Q=0;return}if((v||p.weak)&&e-J<(p.plain?62:28))return;Q&&++ei>20&&(Z=e-Q>45?Z+1:Math.max(0,Z-.34))>14&&y>1&&(y=Math.max(1,y*.78),_.setPixelRatio(y),G(),Z=0,ei=0),Q=e;let t=Math.min(.05,(e-J)/1e3);J=e;let n=c(),r=+!s;s||(Y+=t,X+=t*(n?n.bpm:96)/120),N.uT.value=Y,N.uBeat.value=X,N.uAmp.value=s?0:(n?1.35:.8)*(1-.45*B.mix),N.uMix.value=B.mix,N.uEnergy.value+=((n?.25+n.energy:.25)-N.uEnergy.value)*.2;let i=1-Math.exp(-t*4);K.sx+=(K.x-K.sx)*i,K.sy+=(K.y-K.sy)*i;let a=B.h/1e3,l=K.sx*17*a*r,u=-K.sy*5*a*r,d=B.h/2/ue;x.position.set(D(B.cx+B.pan)+l,O(B.cy)+u,d),N.uPar.value.set(-l*.5/T,-u*.5/E),L.forEach((e,t)=>{e.u.uBeat.value=X+t*.33,e.u.uO.value=B.cast,e.mesh.visible=B.cast>.01;let n=e.mesh.userData.p,r=n.zf*F.d,i=r+N.uLift.value.getComponent(t)*.09*F.d,a=(F.d-i)/(F.d-r),o=(e.box[3]-e.box[1])/2*e.mesh.scale.y,s=n.hy-o;e.mesh.position.set(F.x+(n.hx-F.x)*a,F.y+(s-F.y)*a+o,i)});let f=L[0].u;R.position.set(-78+Math.sin(Y+.9)*f.uSway.value,239.5+(Math.sin(Y*1.7)*.35+Math.abs(Math.sin(X*Math.PI))*.65)*f.uBob.value,0),rn.uT.value=Y,rn.uO.value=B.cast;let m=Math.min(1,Math.max(0,(B.h-520)/300));if(on.forEach((e,t)=>{let{o:n,p:r,rotors:i}=e.userData;e.visible=m>0,e.position.x=r.hx+Math.sin(Y*.42+n)*46,e.position.y=r.hy+Math.sin(Y*.9+n)*13,e.rotation.set(.34+Math.sin(Y*.7+n)*.05,(t?-.35:.35)+Math.sin(Y*.3+n)*.35,-Math.cos(Y*.42+n)*.13),i.forEach((e,t)=>{e.rotation.y=Y*(31+t)*(t%2?1:-1)})}),sn.forEach((e,t)=>{e.rotation.set(Math.sin(Y*.2+t)*.18,Math.sin(Y*.16+t*2)*.8,0),e.userData.pm.uniforms.uT.value=Y,e.userData.pm.uniforms.uO.value=m,e.userData.lines.material.opacity=.95*m}),z){let e=B.h*W*1.24,n=B.h*1.24,r=B.cx+B.pan-e/2,i=B.cy-n/2,o=.45+.55*a,s=(e,t,n)=>t+((e-t)%n+n)%n;for(let c of cn)c.y=s(c.y+c.v*t*(.4+a*.6),i,n),c.x=s(c.x+Math.sin(Y*.8+c.r)*14*t,r,e),c.r+=c.rs*t,$.position.set(D(c.x),O(c.y),c.z*d),$.rotation.set(c.r*1.3,c.r,c.r*.6),$.scale.setScalar(c.s*o*(1-c.z)),$.updateMatrix(),c.m.setMatrixAt(c.i,$.matrix);er.forEach(e=>{e.instanceMatrix.needsUpdate=!0})}_.render(b,x),o(or,sr,V,{centre:B.cx+B.pan,wide:B.h*W})}p.onVisible(e=>{ur=e}),b.traverse(e=>{for(let t of[e.material].flat())t&&(t.forceSinglePass=!0)}),G(),await _.compileAsync(b,x);for(let e of[j,lt,ut,...M])await se(e);return{start(){p.onResize(G),requestAnimationFrame(ti)},sleep(e){dr=e},flyTo:function(e,t){et[e]||(e=`home`);let n=e!==V;V=e,ar(null),tr(e===`vasudaikam`?dn:un);let r=rr(e);if(C.killTweensOf(B),t||s||!n)return Object.assign(B,r,{pan:0}),Promise.resolve();let i=1.5;return C.to(B,{mix:r.mix,duration:i*.6,delay:r.mix?i*.12:i*.3,ease:`power1.inOut`}),C.to(B,{cast:r.cast,duration:i*.45,delay:r.cast?i*.45:0,ease:`power1.out`}),C.to(B,{cx:r.cx,cy:r.cy,h:r.h,pan:0,duration:i,ease:`power3.inOut`}).then()},hover:ar,zoneAt:cr,panBy:lr,aReady:en,onLayout(e){nr=e}}}export{A as createScene};