// Vỏ cây: rãnh nứt, mấu, rêu ở gốc và phần thân chìm trong bóng tán. Tính theo toạ độ của chính thân cây nên không cần ảnh.
import * as THREE from 'three';
import { toon, cloudShade } from './anime.js';

const MODE = { round: 0, cherry: 1, cedar: 2, pine: 3, palm: 4 }, made = new Map();
/** kind: round (vỏ nứt dọc), cherry (vằn ngang bóng), cedar (thớ dọc dài), pine (vảy mai rùa), palm (đốt ngang). */
export function barkMaterial(kind, color) {
  const key = kind + color; if (made.has(key)) return made.get(key); const m = toon(color, {}); made.set(key, m); m.customProgramCacheKey = () => 'world-bark' + MODE[kind];
  m.onBeforeCompile = s => { cloudShade(s);
    s.vertexShader = 'varying vec3 vB, vBn; varying float vId;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vB = position; vBn = normal; vId = 0.;
      #ifdef USE_INSTANCING
        vId = fract(instanceMatrix[3].x * .37 + instanceMatrix[3].z * .71); vBn = normalize(mat3(instanceMatrix) * normal);
      #endif`);
    s.fragmentShader = `varying vec3 vB, vBn; varying float vId; float bh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float bn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(bh(i), bh(i + vec2(1, 0)), f.x), mix(bh(i + vec2(0, 1)), bh(i + 1.), f.x), f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = normalize(vBn); float a = atan(vB.z + .05, vB.x + .03), y = vB.y + vId * 7., near = 1.; vec2 q = vec2((vB.x + vB.z * .8) * 1.0 + a * .22, y); float rid, crack;
      ${{
        0: 'float w = q.x * 13. + 1.3 * bn(vec2(q.x * 3., y * 2.2)) ; rid = abs(fract(w + .45 * bn(vec2(q.x * 9., y * 3.))) - .5) * 2.; crack = smoothstep(.04, .34, rid) * (.75 + .25 * bn(vec2(q.x * 30., y * 9.)));',
        1: 'float w = y * 9. + 1.2 * bn(vec2(q.x * 5., y * 2.)); rid = abs(fract(w) - .5) * 2.; crack = mix(1., smoothstep(.02, .22, rid), step(.42, bn(vec2(q.x * 8., floor(w) * 3.1)))) * (.8 + .2 * bn(vec2(q.x * 26., y * 6.)));',
        2: 'float w = q.x * 22. + .8 * bn(vec2(q.x * 6., y * .7)); rid = abs(fract(w) - .5) * 2.; crack = smoothstep(.0, .4, rid) * (.7 + .3 * bn(vec2(q.x * 40., y * 2.)));',
        3: 'vec2 c = vec2(q.x * 7., y * 4.2); c.x += .5 * floor(mod(c.y, 2.)); c += .35 * vec2(bn(q * 6.), bn(q * 6. + 9.)); vec2 e = abs(fract(c) - .5); rid = 1. - max(e.x, e.y) * 2.; crack = smoothstep(.02, .26, rid) * (.76 + .36 * bh(floor(c)));',
        4: 'float w = y * 5.5; rid = abs(fract(w) - .5) * 2.; crack = smoothstep(.0, .3, rid) * (.82 + .18 * bn(vec2(q.x * 30., y * 20.)));',
      }[MODE[kind]]}
      vec3 b = diffuseColor.rgb; b *= mix(vec3(.36, .33, .42), vec3(1.12, 1.08, 1.02), crack); b *= .8 + .4 * bn(vec2(q.x * 2.2, y * 1.3));
      float moss = smoothstep(1.3, .05, vB.y) * smoothstep(.35, .75, bn(vec2(q.x * 4., y * 3.)) + .25 * n.y); b = mix(b, vec3(.17, .24, .09) * (.7 + .6 * bn(q * 24.)), moss * .75);
      b *= mix(.52, 1., smoothstep(-.1, .55, vB.y)) * mix(1., .56, smoothstep(1.7, 3.6, vB.y)); diffuseColor.rgb = b; }`); }; // sát gốc và chui vào tán thì tối
  return m;
}
