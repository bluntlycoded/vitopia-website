import{A as e,Bt as t,Et as n,F as r,G as i,K as a,M as o,Nt as s,Pt as c,S as l,St as u,U as d,Xt as f,Y as p,Zt as m,bt as h,c as g,f as _,ht as ee,lt as v,m as te,n as ne,nt as y,q as re,qt as ie,rt as b,v as x,vt as ae}from"./three.module-oiuiujvm.js";import{t as S}from"./gsap-BC-tJYOx.js";var C=2576,w=1061,oe=35,se=Math.tan(oe/2*Math.PI/180),T=e=>e-C/2,E=e=>w/2-e,ce=[`sports`,`stage`,`vasudaikam`],le={home:{home:!0,mix:0,cast:1},sports:{cx:520,cy:800,w:1e3,ph:620,px:640,mix:1,cast:0},stage:{cx:1215,cy:790,w:1130,ph:640,px:1290,mix:1,cast:0},vasudaikam:{cx:1960,cy:780,w:1130,ph:660,px:1985,mix:1,cast:0},passes:{cx:1130,cy:800,w:1180,ph:640,px:1285,mix:0,cast:1},merch:{cx:1130,cy:800,w:1180,ph:640,px:1285,mix:0,cast:1},contact:{cx:1288,cy:420,w:1700,ph:800,px:1288,mix:1,cast:0}},ue=[{key:`ball`,box:[759,594.2,1057,1060.9],z:.07,sway:5,bob:9,sp:1},{key:`girl`,box:[1106.9,627.7,1465.3,1060.9],z:.12,sway:3,bob:4,sp:.7},{key:`dancer`,box:[1470,364.2,1977,1060.9],z:.09,sway:5,bob:8,sp:.85}],de=[450,1288,2090],D=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,et=`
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
}`,tt=`
varying vec2 vUv; uniform float uT, uBeat, uSway, uBob, uSp;
void main(){
  vUv = uv; vec3 p = position; float h = uv.y;
  p.x += pow(h, 1.6) * sin(uT * uSp + h * .9) * uSway;
  p.y += h * (sin(uT * uSp * 1.7) * .35 + abs(sin(uBeat * 3.14159)) * .65) * uBob;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,nt=`
varying vec2 vUv; uniform sampler2D tex; uniform float uO, uT; uniform vec2 uPx;
void main(){
  vec4 c = texture2D(tex, vUv);
  float a1 = texture2D(tex, vUv + uPx * vec2(-5., 5.)).a, a2 = texture2D(tex, vUv + uPx * vec2(5., 5.)).a;
  vec3 rim = vec3(1., .78, .45) * (1. - a1) + vec3(1., .45, .75) * (1. - a2);
  c.rgb += rim * (.16 + .10 * sin(uT * 1.4)) * c.a;
  gl_FragColor = vec4(c.rgb, c.a * uO);
}`,rt=`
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
}`;function it(){let r=new e,i=e=>new te().setHex(e,p),a=e=>new v({color:i(e),transparent:!0}),o=a(8163261),s=a(4541816),l=new b({color:i(8120831),transparent:!0}),u=new b({color:i(1709360),side:1,transparent:!0}),d=(e,t,n,i=1.1)=>[t,u].map((t,a)=>{let o=new y(e,t);return o.position.set(...n),a&&o.scale.setScalar(i),r.add(o),o}),f=new t(20,28,18);f.scale(1.25,.62,1),d(f,o,[0,0,0],1.12),d(new t(8,20,14),l,[0,-7,17],1.18);let h=[];for(let[t,i]of[[-1,1],[1,1],[-1,-1],[1,-1]]){let a=new m(t*42,8,i*26).normalize(),l=new n().setFromUnitVectors(new m(0,1,0),a);d(new x(2.6,3.8,46,10),o,[t*34,5,i*21],1.18).forEach(e=>e.quaternion.copy(l)),d(new x(5,5,12,14),s,[t*54,11,i*33],1.16);let u=new y(new _(27,40),new c({transparent:!0,depthWrite:!1,side:2,vertexShader:D,fragmentShader:`varying vec2 vUv; void main(){ vec2 q = vUv*2.-1.; float r = length(q), a = atan(q.y,q.x); float b = .16 + .34*pow(abs(cos(a)),14.) + .5*smoothstep(.9,.97,r)*(1.-smoothstep(.98,1.,r)); gl_FragColor = vec4(.82,.93,1.,b); }`}));u.rotation.x=-Math.PI/2;let f=new e;f.position.set(t*54,19,i*33),f.add(u),r.add(f),h.push(f)}for(let e of[-1,1])d(new x(1.5,1.5,24,8),s,[e*11,-19,4],1.3);return r.userData.rotors=h,r}function at(t,n,r){let a=t,o=()=>(a=a*16807%0x7fffffff)/0x7fffffff,s=[];for(let e=0;s.length<11&&e<4e3;e++){let t=new m((o()*2-1)*n,(o()*2-1)*r,(o()*2-1)*n*.6);(e>600||s.every(e=>e.distanceTo(t)>n*.45))&&s.push(t)}let l=new e,f=[];s.forEach((e,t)=>s.map((t,n)=>[e.distanceTo(t),n]).sort((e,t)=>e[0]-t[0]).slice(1,4).forEach(([,n])=>{n>t&&f.push(e,s[n])}));let h=new i(new g().setFromPoints(f),new d({color:new te().setHex(0xd4eeff,p),dashSize:5,gapSize:5,transparent:!0,opacity:.75,depthWrite:!1}));h.computeLineDistances();let _=new c({transparent:!0,depthWrite:!1,blending:2,uniforms:{uT:{value:0},uO:{value:1},uS:{value:1}},vertexShader:`varying float vA; uniform float uT, uS; void main(){ vA = .75 + .25*sin(uT*3. + position.x); gl_PointSize = 26.*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,fragmentShader:`varying float vA; uniform float uO; void main(){ float r = length(gl_PointCoord - .5) * 2.; float g = exp(-r*r*5.)*.7 + 1. - smoothstep(.2, .34, r); gl_FragColor = vec4(vec3(.78,.93,1.), g*vA*uO); }`});return l.add(h,new u(new g().setFromPoints(s),_)),l.userData={lines:h,pm:_},l}async function O(e,{onFrame:t,reduced:n,getAudio:i,calm:u=Promise.resolve()}){let d=matchMedia(`(pointer: coarse)`).matches,g=new ne({canvas:e,antialias:!d,powerPreference:`high-performance`});g.outputColorSpace=p;let _=Math.min(screen.width,screen.height)<700||matchMedia(`(pointer: coarse)`).matches||g.capabilities.maxTextureSize<4096||screen.width*devicePixelRatio<2400,v=Math.min(devicePixelRatio||1,_?1.6:2);g.setPixelRatio(v);let x=new s,O=new ae(oe,1,5,8e3),ot=new ie,k=async(e,t=!0)=>{let n=await ot.loadAsync(`/art/`+e);return n.colorSpace=``,n.generateMipmaps=t,n.anisotropy=4,n.minFilter=t?re:a,n},st=async e=>{try{await e.image.decode()}catch{}g.initTexture(e),await new Promise(e=>setTimeout(e,16))},ct=_?`_2k`:``,[A,lt,ut,...j]=await Promise.all([k(`pB${ct}.webp`),k(`m1.webp`,!1),k(`m2.webp`,!1),...ue.map(e=>k(`hero_${e.key}.webp`))]),M={tA:{value:A},tB:{value:A},tM1:{value:lt},tM2:{value:ut},uMix:{value:0},uT:{value:0},uBeat:{value:0},uAmp:{value:1},uEnergy:{value:0},uLift:{value:new m},uPar:{value:new f}},N={transparent:!0,depthWrite:!1,depthTest:!1},dt=new y(new h(C,w),new c({...N,transparent:!1,uniforms:M,vertexShader:D,fragmentShader:et}));dt.renderOrder=0,x.add(dt);let en=u.then(()=>k(`pA${ct}.webp`)).then(async e=>{await st(e),M.tA.value=e}),P={x:0,y:0,d:1600},tn=[],F=(e,t,n,r)=>{let i={obj:e,x:t,y:n,zf:r,s:e.scale.x,hx:0,hy:0};return e.userData.p=i,tn.push(i),x.add(e),e},nn=()=>tn.forEach(e=>{let t=1-e.zf;e.hx=P.x+(T(e.x)-P.x)*t,e.hy=P.y+(E(e.y)-P.y)*t,e.obj.position.set(e.hx,e.hy,e.zf*P.d),e.obj.scale.setScalar(e.s*t)}),I=ue.map((e,t)=>{let[r,i,a,o]=e.box,s=j[t].image,l={tex:{value:j[t]},uT:M.uT,uBeat:{value:0},uSway:{value:n?0:e.sway},uBob:{value:n?0:e.bob},uSp:{value:e.sp},uO:{value:1},uPx:{value:new f(1/s.width,1/s.height)}},u=new y(new h(a-r,o-i,10,24),new c({...N,uniforms:l,vertexShader:tt,fragmentShader:nt}));return u.renderOrder=20+t,F(u,(r+a)/2,(i+o)/2,e.z),{...e,mesh:u,u:l}}),L={uT:{value:0},uO:{value:1}},R=new y(new h(88,88),new c({...N,uniforms:L,vertexShader:D,fragmentShader:rt}));R.renderOrder=24,I[0].mesh.add(R),x.add(new o(0xf2f6ff,4153216,2.4));let rn=new l(0xfff0d8,2.2);rn.position.set(-1,2,3),x.add(rn);let an=[[506,262,.05,1.02,0],[2148,276,.06,.98,2.4]].map(([e,t,n,r,i])=>{let a=it();return a.scale.setScalar(r),a.traverse(e=>{e.renderOrder=6}),F(a,e,t,n),a.userData.o=i,a}),on=[[815,238,112,62,7],[1822,236,130,66,23]].map(([e,t,n,r,i])=>{let a=at(i,n,r);return a.traverse(e=>{e.renderOrder=4}),F(a,e,t,.02)}),z=n?0:_?70:200,B=[],sn=e=>e.map(e=>new te().setHex(e,p)),cn=sn([0xff5fa2,0xffb534,5822093,6280436,0xff7a3c,0xffe27a]),ln=sn([0xffa21f,0xffc13d,0xff7a1c]),un=[10,30].map(e=>{let t=new r(new h(9,15),new b({side:2,transparent:!0,depthWrite:!1}),Math.max(1,z/2));return t.renderOrder=e,t.frustumCulled=!1,t.visible=z>0,x.add(t),t});for(let e=0;e<z;e++){let t=e%2;B.push({m:un[t],i:e>>1,x:Math.random()*C,y:Math.random()*w,z:t?.13+Math.random()*.2:Math.random()*.06,v:26+Math.random()*40,r:Math.random()*6,rs:1+Math.random()*3,s:.5+Math.random()*.6})}let dn=e=>{B.forEach((t,n)=>t.m.setColorAt(t.i,e[n%e.length])),un.forEach(e=>{e.instanceColor&&(e.instanceColor.needsUpdate=!0)})};dn(cn);let V={cx:C/2,cy:w/2,h:900,mix:0,cast:1,pan:0},H=`home`,U=1,W=1,G=2.4,er=()=>{};function tr(e){let t=le[e],n=G>1.15,r=Math.min(1035,2524/G),i=t.home?r:Math.min(n?t.w/G:t.ph,r),a=i*G,o=t.home?C/2:n?t.cx:t.px,s=t.home?w:t.cy;return o=Math.min(2550-a/2,Math.max(26+a/2,o)),s=Math.min(1053-i/2,Math.max(i/2+4,s)),{cx:o,cy:s,h:i,mix:t.mix,cast:t.cast}}function nr(){let t=e.parentElement;U=Math.max(1,t.clientWidth),W=Math.max(1,t.clientHeight),G=U/W,g.setSize(U,W,!1),O.aspect=G,O.updateProjectionMatrix();let n=tr(`home`);P.x=T(n.cx),P.y=E(n.cy),P.d=n.h/2/se,nn(),S.isTweening(V)||Object.assign(V,tr(H)),on.forEach(e=>{e.userData.pm.uniforms.uS.value=v*Math.min(1,U/1500+.25)});let r=W/n.h;er({k:r,x:e=>(e-n.cx+n.h*G/2)*r,y:e=>(e-n.cy+n.h/2)*r,wide:G>1.15})}let K={x:0,y:0,sx:0,sy:0},rr=null;addEventListener(`pointermove`,e=>{e.pointerType===`mouse`&&(K.x=e.clientX/innerWidth*2-1,K.y=e.clientY/innerHeight*2-1)},{passive:!0});function ir(e){if(e===rr)return;rr=e;let t=t=>+(ce[t]===e);S.to(M.uLift.value,{x:t(0),y:t(1),z:t(2),duration:n?0:.6,ease:`power3.out`,overwrite:!0})}let q=new m,ar=(e,t,n)=>{let r=e<860?0:e<1720?1:2,i=n?1:1+.08*M.uLift.value.getComponent(r);return e=de[r]+(e-de[r])*i,t=w+(t-w)*i,q.set(T(e),E(t),0).project(O),[(q.x+1)/2*U,(1-q.y)/2*W]},or=()=>(R.getWorldPosition(q).project(O),[(q.x+1)/2*U,(1-q.y)/2*W,88*R.parent.scale.x*W/(2*se*(O.position.z-R.parent.position.z))]),sr=t=>{let n=e.getBoundingClientRect(),r=V.cx+V.pan+((t-n.left)/n.width-.5)*V.h*G;return r<1075?`sports`:r<1475?`stage`:`vasudaikam`},cr=e=>{if(H!==`home`)return;let t=Math.max(0,(2524-V.h*G)/2);V.pan=Math.max(-t,Math.min(t,V.pan-e*V.h/W))},J=performance.now(),Y=0,X=0,lr=!0,ur=!1,Z=0,dr=0,Q=0,$=new ee;function ei(e){if(requestAnimationFrame(ei),!lr||ur||document.hidden){J=e,Q=0;return}if(_&&e-J<28)return;_&&Q&&++dr>20&&(Z=e-Q>45?Z+1:Math.max(0,Z-.34))>14&&v>1&&(v=Math.max(1,v*.78),g.setPixelRatio(v),nr(),Z=0,dr=0),Q=e;let r=Math.min(.05,(e-J)/1e3);J=e;let a=i(),o=+!n;n||(Y+=r,X+=r*(a?a.bpm:96)/120),M.uT.value=Y,M.uBeat.value=X,M.uAmp.value=n?0:(a?1.35:.8)*(1-.45*V.mix),M.uMix.value=V.mix,M.uEnergy.value+=((a?.25+a.energy:.25)-M.uEnergy.value)*.2;let s=1-Math.exp(-r*4);K.sx+=(K.x-K.sx)*s,K.sy+=(K.y-K.sy)*s;let c=V.h/1e3,l=K.sx*17*c*o,u=-K.sy*5*c*o,d=V.h/2/se;O.position.set(T(V.cx+V.pan)+l,E(V.cy)+u,d),M.uPar.value.set(-l*.5/C,-u*.5/w),I.forEach((e,t)=>{e.u.uBeat.value=X+t*.33,e.u.uO.value=V.cast,e.mesh.visible=V.cast>.01;let n=e.mesh.userData.p,r=n.zf*P.d,i=r+M.uLift.value.getComponent(t)*.09*P.d,a=(P.d-i)/(P.d-r),o=(e.box[3]-e.box[1])/2*e.mesh.scale.y,s=n.hy-o;e.mesh.position.set(P.x+(n.hx-P.x)*a,P.y+(s-P.y)*a+o,i)});let f=I[0].u;R.position.set(-78+Math.sin(Y+.9)*f.uSway.value,239.5+(Math.sin(Y*1.7)*.35+Math.abs(Math.sin(X*Math.PI))*.65)*f.uBob.value,0),L.uT.value=Y,L.uO.value=V.cast;let p=Math.min(1,Math.max(0,(V.h-520)/300));if(an.forEach((e,t)=>{let{o:n,p:r,rotors:i}=e.userData;e.visible=p>0,e.position.x=r.hx+Math.sin(Y*.42+n)*46,e.position.y=r.hy+Math.sin(Y*.9+n)*13,e.rotation.set(.34+Math.sin(Y*.7+n)*.05,(t?-.35:.35)+Math.sin(Y*.3+n)*.35,-Math.cos(Y*.42+n)*.13),i.forEach((e,t)=>{e.rotation.y=Y*(31+t)*(t%2?1:-1)})}),on.forEach((e,t)=>{e.rotation.set(Math.sin(Y*.2+t)*.18,Math.sin(Y*.16+t*2)*.8,0),e.userData.pm.uniforms.uT.value=Y,e.userData.pm.uniforms.uO.value=p,e.userData.lines.material.opacity=.95*p}),z){let e=V.h*G*1.24,t=V.h*1.24,n=V.cx+V.pan-e/2,i=V.cy-t/2,a=.45+.55*c,o=(e,t,n)=>t+((e-t)%n+n)%n;for(let s of B)s.y=o(s.y+s.v*r*(.4+c*.6),i,t),s.x=o(s.x+Math.sin(Y*.8+s.r)*14*r,n,e),s.r+=s.rs*r,$.position.set(T(s.x),E(s.y),s.z*d),$.rotation.set(s.r*1.3,s.r,s.r*.6),$.scale.setScalar(s.s*a*(1-s.z)),$.updateMatrix(),s.m.setMatrixAt(s.i,$.matrix);un.forEach(e=>{e.instanceMatrix.needsUpdate=!0})}g.render(x,O),t(ar,or,H)}new IntersectionObserver(([e])=>{lr=e.intersectionRatio>.12},{threshold:[0,.12,.2]}).observe(e),x.traverse(e=>{for(let t of[e.material].flat())t&&(t.forceSinglePass=!0)}),nr(),await g.compileAsync(x,O);for(let e of[A,lt,ut,...j])await st(e);return{start(){new ResizeObserver(nr).observe(e.parentElement),requestAnimationFrame(ei)},sleep(e){ur=e},flyTo:function(e,t){le[e]||(e=`home`);let r=e!==H;H=e,ir(null),dn(e===`vasudaikam`?ln:cn);let i=tr(e);if(S.killTweensOf(V),t||n||!r)return Object.assign(V,i,{pan:0}),Promise.resolve();let a=1.5;return S.to(V,{mix:i.mix,duration:a*.6,delay:i.mix?a*.12:a*.3,ease:`power1.inOut`}),S.to(V,{cast:i.cast,duration:a*.45,delay:i.cast?a*.45:0,ease:`power1.out`}),S.to(V,{cx:i.cx,cy:i.cy,h:i.h,pan:0,duration:a,ease:`power3.inOut`}).then()},hover:ir,zoneAt:sr,panBy:cr,aReady:en,onLayout(e){er=e}}}export{O as createScene};