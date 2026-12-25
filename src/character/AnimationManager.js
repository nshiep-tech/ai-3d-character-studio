import * as THREE from 'three';
/** Bọc AnimationMixer: một clip nền chạy chính, chuyển clip bằng hòa trộn. */
export class AnimationManager {
  constructor(root, clips) { this.mixer = new THREE.AnimationMixer(root); this.actions = {}; for (const c of clips) this.actions[c.name] = this.mixer.clipAction(c); this.current = null; this.name = ''; this.seq = 0; this.waiters = [];
    this.mixer.addEventListener('finished', e => { this.waiters = this.waiters.filter(w => w.a !== e.action || (w.r(true), false)); }); }
  play(name, { fade = 0.3, once = false, speed = 1, restart = false } = {}) {
    const a = this.actions[name]; if (!a) throw new Error(`Thiếu hoạt ảnh ${name}`);
    if (a === this.current && !restart) { a.timeScale = speed; return a; }
    this.seq = (this.seq + 1) & 255; a.reset(); a.enabled = true; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed; a.setEffectiveWeight(1); a.play();
    if (this.current && this.current !== a) this.current.crossFadeTo(a, fade, false); this.current = a; this.name = name; return a;
  }
  /** Phát một lần, xong khi còn `early` giây để kịp hòa trộn. */
  once(name, { fade = 0.3, early = 0.3, speed = 1 } = {}) { const a = this.play(name, { fade, once: true, speed, restart: true }); return { action: a, get done() { return a.time >= a.getClip().duration - early * speed || !a.isRunning(); } }; }
  progress() { const a = this.current; return a ? a.time / a.getClip().duration : 0; }
  update(dt) { this.mixer.update(dt); }
}
