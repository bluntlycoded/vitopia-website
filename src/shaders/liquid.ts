/** Domain-warped paint. Five palette colours are folded into each other; the pointer pushes the paint around. */
export const LIQUID = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uDetail; uniform vec3 uC[5];
float hash(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p+34.345); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<5;i++){ if(float(i)>=uDetail) break; v+=a*noise(p); p=m*p; a*=0.5; } return v; }
void main(){
  vec2 p = vUv; p.x *= uRes.x/uRes.y; vec2 m = uMouse; m.x *= uRes.x/uRes.y;
  float t = uTime*0.07;
  vec2 d = p-m; float push = exp(-dot(d,d)*5.0);
  p += normalize(d+1e-4)*push*0.16;
  vec2 q = vec2(fbm(p*1.5+t), fbm(p*1.5+vec2(5.2,1.3)-t));
  vec2 r = vec2(fbm(p*1.5+3.2*q+vec2(1.7,9.2)+t*1.4), fbm(p*1.5+3.2*q+vec2(8.3,2.8)-t));
  float f = fbm(p*1.3+3.4*r);
  vec3 col = mix(uC[0], uC[1], smoothstep(0.22,0.48,f));
  col = mix(col, uC[2], smoothstep(0.42,0.62,q.y));
  col = mix(col, uC[3], smoothstep(0.52,0.60,r.x)*0.95);
  col = mix(col, uC[4], smoothstep(0.60,0.66,r.y)*0.9);
  float ridge = abs(fract(f*9.0)-0.5); col += (smoothstep(0.42,0.5,ridge)-0.4)*0.09;
  col = mix(uC[0]*0.8, col, smoothstep(-0.25,0.6,vUv.y+0.25*q.x));
  gl_FragColor = vec4(col,1.0);
}`;
