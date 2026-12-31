const e=/swiftshader|llvmpipe|softpipe|software|basic render/i,t=/adreno[^\d]*(?:[2-5]\d\d|6[01]\d)\b|mali-(?:4\d\d|t\d+|g(?:31|51|52|57)\b)|powervr|videocore|tegra|intel[^,]*\b(?:hd|uhd) graphics|\bgma\b|radeon(?:\(tm\))? (?:hd|r[2-5])\b|radeon(?:\(tm\))?(?: rx)?(?: vega)?(?: \d+)? graphics|geforce (?:[2-9]\d\d|gt \d|mx1)/i,n=n=>e.test(n)?`none`:t.test(n)?`weak`:`fine`,r=e=>{if(!e)return`none`;let t=e.getExtension(`WEBGL_debug_renderer_info`);return n(String(e.getParameter(t?t.UNMASKED_RENDERER_WEBGL:e.RENDERER)))};let i=null;const a=()=>i??=createImageBitmap(new Blob([Uint8Array.from(atob(`AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAABwAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAABAAAAAQAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAkbWRhdBIACgg4DP/aQENBpDIOHEJi5OAAFgAAdX1Zu6A=`),e=>e.charCodeAt(0))],{type:`image/avif`})).then(()=>!0,()=>!1),o=async e=>{let t=new URL(e,location.href),n=await fetch(e).catch(e=>{if(t.origin===location.origin)throw e;return fetch(t.pathname)});if(!n.ok)throw Error(`${e}: ${n.status}`);return n.blob()},s=/* @__PURE__ */ new Map;function c(e,t){for(let n of e)if(!s.has(n)){let e=l(n,{small:!0,...t});e.catch(()=>{}),s.set(n,e)}}async function l(e,{small:t=!1,...n}={}){let r=s.get(e);if(r)return s.delete(e),r;if(t&&await a())try{return await createImageBitmap(await o(`https://vitopia-files.pages.dev/art/${e}.avif`),n)}catch{}return createImageBitmap(await o(`https://vitopia-files.pages.dev/art/${e}.webp`),n)}const u=[`ball`,`girl`,`dancer`],d=e=>e===10?[]:e===9?u.slice(0,2):u,f={ball:[-150,170],girl:[470,-70]},p={11:{ball:[640,1.08,850],girl:[905,1.02,1085],dancer:[1890,1.05,1600],front:[`ball`,`girl`,`dancer`]},12:{ball:[800,1.12,885],girl:[1800,1.2,1665],dancer:[1310,.9,1290],front:[`dancer`,`ball`,`girl`]},13:{ball:[955,1.12,905],girl:[1290,1.2,1265],dancer:[1665,.98,1590],front:[`ball`,`dancer`,`girl`]},14:{ball:[1010,.74,1e3],girl:[1255,.76,1250],dancer:[1530,.74,1530],front:[`ball`,`dancer`,`girl`]},15:{ball:[1390,.96,1060],girl:[1640,1.02,1320],dancer:[1930,1.05,1610],front:[`ball`,`dancer`,`girl`]}},m={ball:[`1., .37, .64`,`.22, .85, .84`],girl:[`.22, .85, .84`,`1., .75, .31`],dancer:[`1., .75, .31`,`1., .37, .64`]},h=(e,t)=>({LOOK:t>10?1:t,TONE:`vec3(${m[e][0]})`,TONE2:`vec3(${m[e][1]})`}),g=.08,_=`
varying vec2 vUv; uniform float uT, uBeat, uSway, uBob, uSp;
void main(){
  vUv = (uv - .5) * ${1.16.toFixed(2)} + .5; vec3 p = position; float h = max(0., vUv.y);
  p.x += pow(h, 1.6) * sin(uT * uSp + h * .9) * uSway;
  p.y += h * (sin(uT * uSp * 1.7) * .35 + abs(sin(uBeat * 3.14159)) * .65) * uBob;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`,v=`
const vec3 NAVY = vec3(.045, .06, .17), PINK = vec3(1., .33, .66), TEAL = vec3(.24, .88, .88), GOLD = vec3(1., .75, .31), IVORY = vec3(1., .96, .87);
float luma(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
vec3 party(float t){ t = fract(t) * 3.; return t < 1. ? mix(PINK, GOLD, smoothstep(.55, 1., t)) : t < 2. ? mix(GOLD, TEAL, smoothstep(1.55, 2., t)) : mix(TEAL, PINK, smoothstep(2.55, 3., t)); }
vec3 night(vec3 c){ float g = luma(c); c = mix(vec3(g), c, .86); return c * mix(vec3(.44, .40, .78), vec3(.86, .74, .90), smoothstep(.12, .8, g)); }
// the three stand in the light of the stage: their own colours, a little brighter than painted
vec3 lit(vec3 c){ return min(pow(c, vec3(.84)) * vec3(1.10, 1.07, 1.06), vec3(1.)); }
`,y=`
precision highp float; varying vec2 vUv; uniform sampler2D tex; uniform float uO, uT, uBeat; uniform vec2 uBox;
${v}
// below the picture's foot it goes on as it ends there: that part is under the edge of the screen
vec2 q(vec2 u){ return vec2(clamp(u.x, .001, .999), clamp(u.y, .002, .999)); }
float A(vec2 u){ return texture2D(tex, q(u)).a * step(0., u.x) * step(u.x, 1.) * step(u.y, 1.); }
float ring(vec2 u, vec2 o, float r){ float s = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; s += A(u + o * r * vec2(cos(a), sin(a))); } return s / 8.; }
float L(vec2 u){ vec4 c = texture2D(tex, q(u)); return luma(c.rgb) * c.a; }
void main(){
  vec2 o = 1. / uBox, u = vUv, px = vUv * uBox; float beat = pow(abs(cos(uBeat * 3.14159)), 6.);
#if LOOK == 7
  float line = floor(px.y / 7.), slip = step(.985, fract(sin(line * 12.9898 + floor(uT * 7.) * 4.1) * 43758.5453)); u.x += slip * .035;
#endif
  vec4 c = texture2D(tex, q(u)); float a = A(u), g = luma(c.rgb);
  float left = 1. - .5 * (A(u + o * vec2(-3., 2.)) + A(u + o * vec2(-8., 5.))), right = 1. - .5 * (A(u + o * vec2(3., 2.)) + A(u + o * vec2(8., 5.)));
  float foot = mix(.42, 1., smoothstep(0., .34, u.y)); vec3 k; float out_ = 0.; vec3 glow = vec3(0.);
#if LOOK == 1 || LOOK == 9
  float both = min(left, right); left -= both; right -= both;   // on a finger the two lights would meet and wash it white
  k = lit(c.rgb) * mix(.86, 1., smoothstep(0., .30, u.y)) + PINK * left * (.42 + .25 * beat) + TEAL * right * (.42 + .25 * beat);
#elif LOOK == 2
  float e = 1. - ring(u, o, 3.2), ink = smoothstep(.10, .34, abs(L(u + o * vec2(2.2, 0.)) - L(u - o * vec2(2.2, 0.))) + abs(L(u + o * vec2(0., 2.2)) - L(u - o * vec2(0., 2.2))));
  k = night(c.rgb) * .72 * foot + TONE * (ink * .16 + .10 * g) + mix(TONE, IVORY, .35) * smoothstep(.12, .5, e) * 1.1; out_ = (ring(u, o, 7.) * .75 + ring(u, o, 15.) * .45) * (.70 + .30 * beat); glow = TONE;
#elif LOOK == 3
  k = mix(vec3(.030, .030, .095), vec3(.085, .05, .19), u.y) + PINK * left * .95 + TEAL * right * .95 + NAVY * smoothstep(.55, .95, g) * .55; out_ = ring(u, o, 14.) * (.16 + .16 * beat); glow = vec3(.62, .36, 1.);
#elif LOOK == 4
  float s = floor(clamp(g * 1.25, 0., .999) * 5.) / 4.; k = s < .5 ? mix(NAVY, TONE * .62, s * 2.) : mix(TONE * .62, mix(TONE, IVORY, .55), s * 2. - 1.); k = k * mix(.6, 1., foot) + TONE2 * max(left, right) * .55;
#elif LOOK == 5
  float w = 0.; vec3 lit = vec3(0.); for (int i = 0; i < 3; i++) { float f = float(i), d = px.x * (.34 + .22 * f) * (i == 1 ? -1. : 1.) + px.y, m = abs(fract(d / 230. - uT * (.16 + .05 * f) + f * .37) - .5) * 230.; float b = exp(-m * m / 26.) + .28 * exp(-m * m / 700.); lit += b * (i == 0 ? PINK : i == 1 ? TEAL : GOLD); }
  k = night(c.rgb) * .62 * foot + lit * (.22 + .85 * g) + (PINK * left + TEAL * right) * .45;
#elif LOOK == 6
  vec2 r = mat2(.7071, -.7071, .7071, .7071) * px / 6.4; float d = length(fract(r) - .5), shade = 1. - smoothstep(.05, .75, g), dot_ = 1. - smoothstep(-.09, .09, d - .66 * shade);
  k = mix(mix(TONE, IVORY, .30 + .5 * g) , NAVY, dot_ * .94); k = mix(k, night(c.rgb) * 1.12, .34) * mix(.7, 1., foot) + TONE2 * max(left, right) * .5;
#elif LOOK == 7
  float scan = .72 + .28 * sin(px.y * 1.05 - uT * 5.), band = smoothstep(.93, 1., 1. - abs(fract(u.y * .8 - uT * .16) - .5) * 2.);
  k = mix(vec3(.02, .16, .30), mix(TEAL, IVORY, .35), pow(g, .8)) * scan + TEAL * (max(left, right) * .8 + band * .45); a *= mix(.25, .90, smoothstep(0., .30, u.y)) * (.93 + .07 * sin(uT * 23.)); out_ = ring(u, o, 13.) * .30; glow = TEAL;
#elif LOOK == 8
  float n = abs(L(u + o * vec2(1.7, 0.)) - L(u - o * vec2(1.7, 0.))) + abs(L(u + o * vec2(0., 1.7)) - L(u - o * vec2(0., 1.7))), shine = .82 + .30 * smoothstep(.90, 1., sin((px.x + px.y) * .006 - uT * 1.1));
  k = mix(NAVY, mix(GOLD * .50, IVORY * .92, smoothstep(.55, 1., g)), smoothstep(.14, .80, g)) * mix(.7, 1., foot) + GOLD * shine * (smoothstep(.12, .40, n) * .34 + smoothstep(.15, .5, 1. - ring(u, o, 3.)) * .75); out_ = ring(u, o, 11.) * .16; glow = GOLD;
#endif
  out_ *= 1. - a; float full = a + out_; gl_FragColor = vec4((k * a + glow * out_) / max(full, .001), full * uO);
}`,b=`
precision highp float; varying vec2 vUv; uniform float uT, uO;
${v}
void main(){
  vec2 q = (vUv * 2. - 1.) * 1.4; float r = length(q), ring = 0.;   // the square is 1.4 times the ball: room for the rings of its spin
#if LOOK == 1
  vec2 e = vec2(q.x + q.y * .06, q.y + q.x * .06 + .05); float turn = atan(e.y / .26, e.x), swing = .5 + .5 * sin(turn * 2. + uT * 5.);
  ring = (1. - smoothstep(.0, .035, abs(length(e / vec2(1.34, .27)) - 1.))) * .75 + (1. - smoothstep(.0, .03, abs(length((e + vec2(0., .07)) / vec2(1.24, .25)) - 1.))) * .45;
  ring *= (.25 + .75 * swing) * mix(1., step(1., r), step(0., e.y));   // the far half goes behind the ball
#endif
  if (r > 1.) { if (ring < .01) discard; gl_FragColor = vec4(vec3(1., .95, .88), ring * uO * .7); return; }
  vec3 n = vec3(q, sqrt(max(0., 1. - r * r)));
  float ti = .42; vec3 s = vec3(n.x * cos(ti) - n.y * sin(ti), n.x * sin(ti) + n.y * cos(ti), n.z);
  float a = uT * 3.; s = vec3(s.x * cos(a) + s.z * sin(a), s.y, -s.x * sin(a) + s.z * cos(a));
  float l = min(abs(s.x), min(abs(s.y), abs(abs(s.z) - .42 - s.y * s.y * .35)));
  float seam = 1. - smoothstep(.022, .045, l), rim = smoothstep(.90, .94, r), o = uO;
  float li = dot(n, normalize(vec3(-.45, .65, .6)));
  vec3 c = mix(vec3(.68, .27, .10), vec3(.93, .47, .15), smoothstep(.05, .45, li));
  c = mix(c, vec3(1., .68, .32), smoothstep(.82, .96, li));
#if LOOK == 1
  c *= 1. + .17 * sin(s.x * 64.) * sin(s.y * 64.) * sin(s.z * 64. + 1.);   // the grain of the leather
#endif
  float g = luma(c); vec3 side = mix(TEAL, PINK, step(q.x, 0.));
#if LOOK == 1 || LOOK == 5 || LOOK == 9
  c = mix(LOOK == 5 ? night(c) * 1.1 : lit(c), vec3(.10, .04, .12), max(seam, rim * .6)) + side * smoothstep(.80, .98, r) * .55;
#elif LOOK == 2
  c = mix(NAVY, TONE, max(seam * .85, smoothstep(.86, .92, r)));
#elif LOOK == 3
  c = vec3(.05, .04, .13) + side * (smoothstep(.82, .96, r) * .9 + seam * .16);
#elif LOOK == 4 || LOOK == 6
  c = mix(mix(TONE * .62, mix(TONE, IVORY, .5), smoothstep(.2, .8, li)), NAVY, max(seam, rim));
#elif LOOK == 7
  c = mix(vec3(.03, .22, .36), TEAL, max(max(seam, rim), li * .4)); o *= .85;
#elif LOOK == 8
  c = mix(NAVY * 1.2, GOLD, max(seam, rim));
#endif
  c = mix(c, vec3(1., .93, .84), min(1., ring * .55));
  gl_FragColor = vec4(c, o * (1. - smoothstep(.97, 1., r)));
}`,x={ball:`hero_ball6`,girl:`hero_girl`,dancer:`hero_dancer4`},S=(e,t=1)=>({cast:d(t).map(t=>`${x[t]}${e?`_m`:``}`),wide:e?`night_2k`:`night`,up:`night-up`}),C={imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`},w=(e,t)=>postMessage({part:e,...t}),T={};let E=null,D=null,O=null,k=null;const A={scene:{async open({canvas:e,reduced:t,env:n,size:r,hidden:i}){Object.assign(T,{size:r,hidden:i,audio:null,seen:!0,pointer:null}),E=n;let a=S(n.small,n.people);c([r.w/Math.max(1,r.h)<1.15?a.up:a.wide,...a.cast],C);for(let t of[`webglcontextlost`,`webglcontextrestored`])e.addEventListener(t,()=>w(`scene`,{does:t}));let{createScene:o}=await import(`./scene-DjGw-qb4.js`);D=await o(e,{reduced:t,getAudio:()=>T.audio,env:{...E,size:()=>T.size,hidden:()=>T.hidden,onPointer:e=>{T.move=e},onVisible:e=>{T.see=e,e(T.seen)},onResize:e=>{k=e}},onFrame(e){w(`scene`,{does:`frame`,shows:e})}})},size(e){T.size=e,k?.()},pointer(e){T.move?.(...e)},seen(e){T.seen=e,T.see?.(e)},hidden(e){T.hidden=e},audio(e){T.audio=e},start:()=>{D.start(),k?.()},sleep:e=>D.sleep(e)},flight:{async open({canvas:e,...t}){O=await(await import(`./flight-CYikUWIu.js`)).createFlight(e,t)},size:e=>O?.size(...e),still:()=>O.still(),fly:async()=>{await O.fly()},halt:()=>O?.halt(),tidy:()=>{O?.tidy(),O=null}}};addEventListener(`message`,async({data:{part:e,does:t,value:n,n:r}})=>{try{await A[e][t](n),r&&w(e,{re:r})}catch(n){r?w(e,{re:r,error:String(n?.message??n)}):console.warn(`3D`,e,t,n)}});let j=!1,M=null;try{let e=e=>typeof requestAnimationFrame==`function`?new OffscreenCanvas(1,1).getContext(`webgl2`,e):null,t=e({failIfMajorPerformanceCaveat:!0}),n=t??e();(j=!!n)&&(M=r(t)),n?.getExtension(`WEBGL_lose_context`)?.loseContext()}catch{}postMessage({able:j,chip:M}),j&&import(`./scene-DjGw-qb4.js`).catch(()=>{});export{p as a,d as c,l as d,g as i,_ as l,S as n,b as o,f as r,y as s,C as t,h as u};