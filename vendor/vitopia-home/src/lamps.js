import * as THREE from 'three';

/* The rooms behind the windows after sunset. Each lit window is its own thin pane, made together with the window it belongs to
   (details.js), so light never runs over a wall or stops in the middle of a window. By day they are not drawn at all.
   Colour of a pane: r its own number, g the kind of room (0 hostel, 1 office or classroom, 2 lobby or shop), b how bright. */
export const lampMat = () => new THREE.ShaderMaterial({ visible: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { u: { value: 0 } },
  vertexShader: 'varying vec2 q; varying vec3 c; varying float z; void main(){ q = uv; c = instanceColor; vec4 p = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); z = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec2 q; varying vec3 c; varying float z; uniform float u; float h(float k){ return fract(sin(c.r * 91.7 + k * 37.3) * 4375.85); }
    void main(){ float kind = floor(c.g * 4. + .5), t = h(1.), x = q.x, y = q.y; vec3 col = t < .6 ? vec3(1., .6, .27) : t < .88 ? vec3(1., .74, .45) : vec3(.72, .84, 1.); if (kind > 1.5) col = vec3(1., .69, .38);
      vec2 l = (q - vec2(.25 + .5 * h(2.), 1.02)) * vec2(1.7, 1.5); float b = .34 + .3 * y + .62 * exp(-dot(l, l) * 2.6), near = 1. - smoothstep(60., 170., z), d = 1.;
      if (kind < .5) { float s = h(3.), w = .13 + .17 * h(4.), fold = .86 + .14 * sin(x * 44.); if (s < .3) { d = .62 * fold; col *= vec3(1., .86, .74); } else if (s < .8) d = mix(.42 * fold, 1., smoothstep(w - .02, w + .02, x) * smoothstep(w - .02, w + .02, 1. - x)); }
      else if (kind < 1.5) { float s = h(5.) * .62; if (y > 1. - s) d = .66 + .12 * step(.5, fract(y * 11.)); if (y < .24 + .06 * step(.5, fract(x * 1.5 + h(6.)))) d *= .5; }
      else { b = .62 + .38 * y; }
      gl_FragColor = vec4(col * b * mix(.8, d, near) * c.b * 1.25, u); }` });

/* Warm light from the ground up the walls. Built into the walls' own material before the first picture, because doing it at the first
   press of Evening stopped the picture for a second and a half. Walls of one kind share the work. Returns the setting, 0 day to 1 night. */
export function litWalls(mats) {
  const u = { value: 0 };
  for (const m of mats) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(), flood = m.userData.flood;   /* flood: the Central Block, washed in white light from the garden up to its roof */ m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.uDusk = u;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit;').replace('#include <project_vertex>', `#include <project_vertex>\n vec4 lw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n lw = instanceMatrix * lw;\n#endif\n vLit = (modelMatrix * lw).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLit; uniform float uDusk;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { float h = max(vLit.y - .4, 0.); totalEmissiveRadiance += uDusk * diffuseColor.rgb * ${flood ? 'vec3(.80, .92, 1.) * (.34 + .42 * exp(-h / 16.))' : '(vec3(1., .6, .3) * (.5 * exp(-h / 5.) + .1 * exp(-h / 26.)) + vec3(.2, .2, .42) * .2)'}; }`); }; m.customProgramCacheKey = () => 'lit' + (flood ? 'f' : '') + key; m.needsUpdate = true; }
  return u;
}
