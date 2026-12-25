import * as THREE from 'three';
/** Bàn phím, cần ảo cảm ứng, nhấp đôi lên sàn. */
export class ManualInput {
  constructor(canvas, stick, camera, floor, onFloor) {
    this.keys = new Set(); this.sx = this.sy = 0; this.camera = camera; const map = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
    const typing = e => /INPUT|TEXTAREA/.test(e.target.tagName);
    addEventListener('keydown', e => { if (typing(e) || !map[e.code] || e.ctrlKey || e.metaKey) return; this.keys.add(map[e.code]); if (e.code.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => this.keys.delete(map[e.code])); addEventListener('blur', () => this.keys.clear());
    const knob = stick.firstElementChild, mv = e => { const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.sx = x; this.sy = -y; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; }, up = () => { this.sx = this.sy = 0; knob.style.transform = ''; };
    stick.addEventListener('pointerdown', e => { stick.setPointerCapture(e.pointerId); mv(e); }); stick.addEventListener('pointermove', e => { if (stick.hasPointerCapture(e.pointerId)) mv(e); }); stick.addEventListener('pointerup', up); stick.addEventListener('pointercancel', up);
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(); let lt = 0, lx = 0, ly = 0, dx = 0, dy = 0;
    canvas.addEventListener('pointerdown', e => { dx = e.clientX; dy = e.clientY; });
    canvas.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - dx, e.clientY - dy) > 8) return; const now = performance.now(), dbl = now - lt < 380 && Math.hypot(e.clientX - lx, e.clientY - ly) < 28; lt = dbl ? 0 : now; lx = e.clientX; ly = e.clientY; if (!dbl) return; p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(p, camera); const h = ray.intersectObject(floor)[0]; if (h) onFloor(h.point); });
  }
  /** Hướng đi theo camera: { x, z, run } hoặc null. */
  read() {
    const k = this.keys; let x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) + this.sx, y = (k.has('f') ? 1 : 0) - (k.has('b') ? 1 : 0) + this.sy; if (Math.hypot(x, y) < 0.22) return null;
    const e = this.camera.matrixWorld.elements, a = Math.atan2(-e[8], -e[10]), s = Math.sin(a), c = Math.cos(a); return { x: y * s - x * c, z: y * c + x * s, run: k.has('run') || Math.hypot(this.sx, this.sy) > 0.97 };
  }
}
