/** Hanging silk: folds, weave and a follow-spot. uC = cloth, shade. */
export const FABRIC = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform float uDetail; uniform vec3 uC[2];
float hash(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p+34.345); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  float asp = uRes.x/uRes.y; vec2 p = vec2(vUv.x*asp, vUv.y); vec2 m = vec2(uMouse.x*asp, uMouse.y);
  float t = uTime*0.22; float hang = 1.0-vUv.y;
  float d = length((p-m)*vec2(1.0,0.55)); float touch = exp(-d*d*7.0);
  float x = p.x + (noise(vec2(p.x*1.4, p.y*0.7+t))-0.5)*0.26*(0.3+hang) + touch*0.05*sin(d*22.0-uTime*3.0);
  float h = sin(x*15.0+noise(vec2(x*2.0,t))*3.0)*0.55 + sin(x*33.0+t*1.6+p.y*1.3)*0.24;
  if(uDetail>3.5) h += (noise(vec2(x*26.0, p.y*2.0-t))-0.5)*0.34;
  float e = 0.012; float x2 = x+e;
  float h2 = sin(x2*15.0+noise(vec2(x2*2.0,t))*3.0)*0.55 + sin(x2*33.0+t*1.6+p.y*1.3)*0.24;
  float slope = (h2-h)/e*0.02;
  float light = clamp(0.80 + h*0.15 + slope*0.35, 0.42, 1.12);
  vec3 col = mix(uC[1], uC[0], smoothstep(0.38, 0.9, light));
  col += uC[0]*pow(max(light-0.92,0.0)*4.5, 2.0)*0.18;
  vec2 th = vec2(x*uRes.y*0.42, p.y*uRes.y*0.42); col *= 0.965 + 0.05*sin(th.x)*sin(th.y);
  float spot = smoothstep(0.95,0.1, length((vUv-vec2(mix(0.5,uMouse.x,0.3),0.56))*vec2(1.0,0.85)));
  col *= mix(0.66 + 0.42*spot, 0.9 + 0.14*spot, smoothstep(0.25, 0.5, dot(uC[0], vec3(0.3,0.6,0.1)))); // pale cloth stays pale, so dark lettering stays readable
  gl_FragColor = vec4(col,1.0);
}`;
