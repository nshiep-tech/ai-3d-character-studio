import * as THREE from 'three';
export const MOODS = {
  day: { name: 'Ban ngày', sun: '#fff6ec', sunI: 3.2, pos: [-8, 5.1, 2.6], key: '#fbf6f6', keyI: 11.5, sky: '#f1f2f6', ground: '#d8d2ce', hemi: 2.05, env: 1.05, out: 2.1, exp: 1.0, tint: '#ecebef' },
  golden: { name: 'Chiều vàng', sun: '#ffc27a', sunI: 6.5, pos: [-8, 3.3, 3.2], key: '#ffdcb4', keyI: 19, sky: '#fbe6d0', ground: '#cfa680', hemi: 1.4, env: 0.9, out: 1.2, exp: 1.08, tint: '#ffd9a4' },
  soft: { name: 'Dịu mát', sun: '#eaf1fa', sunI: 1.1, pos: [-8, 6, 1.5], key: '#f4f6fb', keyI: 14, sky: '#eef3f9', ground: '#d2cabf', hemi: 2.1, env: 1.05, out: 1.2, exp: 1.02, tint: '#e6eef2' },
};
export class LightingManager {
  constructor(scene, room) {
    this.scene = scene; this.room = room;
    const sun = this.sun = new THREE.DirectionalLight(); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 22 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; sun.target.position.set(0, 0.6, 0);
    const key = this.key = new THREE.SpotLight('#fff', 26, 0, 0.42, 1, 1.6); key.castShadow = true; key.shadow.camera.near = 0.8; key.shadow.camera.far = 6.5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; key.shadow.radius = 9;
    const rim = this.rim = new THREE.SpotLight('#e8efff', 7, 0, 0.5, 1, 1.6);
    this.hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, key, key.target, rim, rim.target, this.hemi); this.shadowLights = [sun, key];
    this.side = 1; this.p = new THREE.Vector3();
  }
  setMood(name, renderer) {
    const m = MOODS[name]; this.mood = name; this.sun.color.set(m.sun); this.sun.intensity = m.sunI; this.sun.position.set(...m.pos);
    this.key.color.set(m.key); this.key.intensity = m.keyI; this.hemi.color.set(m.sky); this.hemi.groundColor.set(m.ground); this.hemi.intensity = m.hemi; renderer.toneMappingExposure = m.exp;
    this.room.setOutside(m.out, m.tint);
    // chụp chính căn phòng làm môi trường phản xạ: ánh sáng trên da và tóc khớp với không gian
    const hidden = this.scene.getObjectByName('character'); if (hidden) hidden.visible = false;
    this.scene.environment = null; const pm = new THREE.PMREMGenerator(renderer); const old = this.rt;
    this.rt = pm.fromScene(this.scene, 0.02, 0.1, 30, { position: new THREE.Vector3(0.3, 1.5, 0.6) }); this.scene.environment = this.rt.texture; this.scene.environmentIntensity = m.env; old?.dispose(); pm.dispose();
    if (hidden) hidden.visible = true;
  }
  /** Đèn chính đi theo nhân vật, giả lập ánh sáng cửa sổ hắt vào mặt. */
  update(dt, ch, camera) {
    const b = ch.bodyPosition(); const a = Math.atan2(camera.position.x - b.x, camera.position.z - b.z) + 0.55; const k = 1 - Math.exp(-dt * 2.5);
    this.p.set(b.x + Math.sin(a) * 2.5, 2.3, b.z + Math.cos(a) * 2.5); if (!this.ready) { this.key.position.copy(this.p); this.ready = true; } this.key.position.lerp(this.p, k);
    this.key.target.position.set(b.x, 0.95, b.z); this.rim.target.position.set(b.x, 1.25, b.z); this.rim.position.set(b.x - Math.sin(a - 0.6) * 2.2, 2.7, b.z - Math.cos(a - 0.6) * 2.2);
  }
}
