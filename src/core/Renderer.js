import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { Lite, isSoftware } from './Lite.js';

export const QUALITY = {
  lite: { dpr: 0.75, shadow: 512, soft: false, post: false },
  low: { dpr: 1.4, shadow: 1024, soft: false, post: false },
  medium: { dpr: 2, shadow: 2048, soft: true, post: false },
  high: { dpr: 2, shadow: 2048, soft: true, post: true },
};
/** Tên card đồ họa mà trình duyệt đang dùng. */
const gpuName = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'), n = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
export class RendererManager {
  constructor(canvas) {
    let gl = null; this.card = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '' : gpuName(); this.soft = isSoftware(this.card); for (const o of [...(this.soft ? [{ antialias: false, powerPreference: 'default' }] : []), { antialias: true, powerPreference: 'high-performance' }, { antialias: false, powerPreference: 'default' }, { antialias: false, powerPreference: 'low-power', precision: 'mediump' }]) { gl = canvas.getContext('webgl2', { alpha: false, depth: true, stencil: false, failIfMajorPerformanceCaveat: false, ...o }); if (gl) { this.weak = !o.antialias; break; } } // máy yếu: thử lại với cấu hình nhẹ dần
    if (!gl) throw new Error('WebGL 2 không khởi động được');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, context: gl });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.lite = new Lite(r); this.level = 'medium'; this.composer = null; this.w = 1; this.h = 1;
  }
  attach(scene, camera) { this.scene = scene; this.camera = camera; }
  setQuality(level, lights) {
    const q = QUALITY[level]; this.level = level; this.renderer.shadowMap.enabled = level !== 'lite'; if (level !== 'lite') this.lite._free(); this.scale = 1;
    this.renderer.shadowMap.type = q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    for (const l of lights) { l.shadow.mapSize.setScalar(q.shadow); l.shadow.map?.dispose(); l.shadow.map = null; }
    this.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    this.composer?.dispose(); this.composer = null; this.dof = null;
    if (q.post) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
      const c = this.composer = new EffectComposer(this.renderer, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      const ao = this.ao = new GTAOPass(this.scene, this.camera, 4, 4);
      ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 0.6, scale: 1.1, samples: 12 }); ao.blendIntensity = 0.85;
      c.addPass(ao); this.dof = new BokehPass(this.scene, this.camera, { focus: 1.6, aperture: 0.0012, maxblur: 0.0075 }); c.addPass(this.dof); c.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.12, 0.7, 0.92)); c.addPass(new OutputPass());
    }
    this.resize(this.w, this.h);
  }
  resize(w, h) {
    this.w = w; this.h = h; const d = Math.min(devicePixelRatio || 1, QUALITY[this.level].dpr) * (this.scale ?? 1);
    this.renderer.setPixelRatio(d); this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(d); this.composer.setSize(w, h); }
  }
  /** Lấy nét vào khuôn mặt; nền mờ rõ khi quay gần, gần như tắt khi quay xa. */
  /** Khi sắp xếp phòng thì tắt xóa phông. */
  plan(on) { this.flat = on; if (this.dof) this.dof.enabled = !on; }
  focus(d) { if (!this.dof) return; this.dof.enabled = !this.flat; const u = this.dof.uniforms; u.focus.value = d; u.aperture.value = 0.0022 * Math.min(1, (1.9 / d) ** 2); u.maxblur.value = 0.009 * Math.min(1, (2.1 / d) ** 2); }
  /** Vẽ cảnh từ một camera bất kỳ theo mức đang chọn. */
  view(camera) { if (this.level !== 'lite') { this.renderer.render(this.scene, camera); return; } const L = this.lite; L.lights(this.light); L.aim(camera); this.room.prepare?.(this.renderer); L.swap(this.scene); try { this.renderer.render(this.scene, camera); } finally { L.back(); } }
  render() { if (this.level === 'lite') { this.lite.render(this.scene, this.camera, this.room, this.light); return; } this.composer ? this.composer.render() : this.renderer.render(this.scene, this.camera); }
}
