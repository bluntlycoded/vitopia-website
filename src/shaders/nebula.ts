export const NEBULA_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
/** Two warped cloud layers drifting past each other. uC = night, violet, rose, turquoise. */
export const NEBULA_FRAG = /* glsl */ `
precision highp float; varying vec2 vUv; uniform float uTime, uScroll, uDetail, uAspect; uniform vec3 uC[4];
float hash(vec2 p){ p = fract(p*vec2(123.34,345.45)); p += dot(p,p+34.345); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<6;i++){ if(float(i)>=uDetail) break; s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=0.5; } return s; }
void main(){
  vec2 p = vec2((vUv.x-0.5)*uAspect, vUv.y-0.5)*2.2 + vec2(0.0, uScroll*1.6); float t = uTime*0.02;
  vec2 q = vec2(fbm(p+t), fbm(p*1.1-t+4.0)); float a = fbm(p*1.3+q*1.8), b = fbm(p*0.8-q*1.2+9.0+uScroll);
  vec3 c = uC[0]; c = mix(c, uC[1], smoothstep(0.42,0.85,a)*0.62); c = mix(c, uC[2], smoothstep(0.52,0.9,b)*0.34); c += uC[3]*pow(smoothstep(0.5,0.8,q.x*a*1.9),2.0)*0.12;
  float v = smoothstep(1.35,0.2,length(vUv-0.5)*1.5); gl_FragColor = vec4(c*(0.55+0.45*v),1.0);
}`;
export const PORTAL_FRAG = /* glsl */ `
precision highp float; varying vec2 vUv; uniform float uTime; uniform vec3 uA, uB; uniform float uAlpha;
void main(){ vec2 p = vUv*2.0-1.0; float r = length(p), a = atan(p.y,p.x);
  float s = sin(a*3.0 + r*9.0 - uTime*0.9)*0.5+0.5, s2 = sin(a*5.0 - r*14.0 + uTime*0.6)*0.5+0.5;
  float rim = smoothstep(0.55,0.98,r)*smoothstep(1.0,0.97,r); vec3 c = mix(uA,uB,s)*(0.25+s2*0.5);
  gl_FragColor = vec4(c, (rim*0.85 + 0.05*s*smoothstep(1.0,0.6,r))*uAlpha); }`;
/** Night inside the first gate, soft at the rim, so the words in front of it are easy to read. */
export const HUSH_FRAG = /* glsl */ `precision highp float; varying vec2 vUv; uniform vec3 uA; uniform float uAlpha; void main(){ float r = length(vUv*2.0-1.0); gl_FragColor = vec4(uA, smoothstep(1.0, 0.72, r)*uAlpha); }`;
export const BEAM_FRAG = /* glsl */ `precision highp float; varying vec2 vUv; uniform vec3 uA; void main(){ float e = smoothstep(0.0,0.5,vUv.x)*smoothstep(1.0,0.5,vUv.x); gl_FragColor = vec4(uA, e*e*pow(vUv.y,1.6)*0.22); }`;
export const UV_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
