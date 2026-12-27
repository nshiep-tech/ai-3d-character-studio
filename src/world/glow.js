// Dấu sáng ở chỗ cốt truyện cần tới, và đêm thả đèn: đèn giấy trôi trên mặt biển.
import * as THREE from 'three';
import { groundHeight } from './terrain.js';
import { LEVEL } from './layout.js';
const N = 70;
export class Glow {
  constructor(scene) {
    const soft = document.createElement('canvas'); soft.width = 4; soft.height = 64; { const g = soft.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, 'rgba(255,232,150,0)'); l.addColorStop(1, 'rgba(255,232,150,.85)'); g.fillStyle = l; g.fillRect(0, 0, 4, 64); }
    this.mark = new THREE.Group(); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 3.4, 14, 1, true).translate(0, 1.7, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soft), transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.beam = beam;
    const bottle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.075, 0.03], [0.075, 0.2], [0.03, 0.27], [0.03, 0.34], [0.036, 0.35], [0, 0.35]].map(p => new THREE.Vector2(...p)), 12), new THREE.MeshToonMaterial({ color: '#8fd8c0', transparent: true, opacity: 0.8 })); bottle.rotation.z = 1.2; bottle.position.y = 0.09; const lamp = this._lamp('#ffcf73'); this.props = { bottle, lamp }; this.mark.add(beam, bottle, lamp); this.mark.visible = false; scene.add(this.mark);
    this.fleet = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.46, 0.42).translate(0, 0.26, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N); this.halo = new THREE.InstancedMesh(new THREE.CircleGeometry(1.1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb65a', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }), N);
    const c = new THREE.Color(); for (let i = 0; i < N; i++) this.fleet.setColorAt(i, c.set(['#ffd98a', '#ffc46b', '#ffe6b0', '#ffb09a'][i % 4])); for (const m of [this.fleet, this.halo]) { m.visible = false; m.frustumCulled = false; scene.add(m); } this.t = 0; this.left = 0; this.o = new THREE.Object3D();
  }
  _lamp(c) { const g = new THREE.Group(), b = new THREE.MeshToonMaterial({ color: '#b8863a' }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10).translate(0, 0.025, 0), b), new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10).translate(0, 0.15, 0), new THREE.MeshBasicMaterial({ color: c })), new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 10).translate(0, 0.3, 0), b), new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14).translate(0, 0.39, 0), b)); return g; }
  /** Thả đèn: trôi từ bờ về cổng đỏ trong ba phút. */
  festival() { this.left = 180; this.age = 0; }
  update(dt, step, player, camera) {
    this.t += dt; const at = step?.at, m = this.mark; m.visible = !!at && !(this.left > 0) && Math.hypot(at[0] - player.x, at[1] - player.z) < 90; if (m.visible) { m.position.set(at[0], step.sea ? LEVEL.sea + 0.15 : groundHeight(...at) + 0.03, at[1]); m.scale.setScalar(step.sea ? 1.8 : 1); for (const k in this.props) this.props[k].visible = step.prop === k; this.beam.material.opacity = 0.6 + Math.sin(this.t * 3) * 0.25; }
    const on = this.left > 0; this.fleet.visible = this.halo.visible = on; if (!on) return; this.left -= dt; this.age += dt; const o = this.o, k = Math.min(1, this.age / 4) * Math.min(1, this.left / 6);
    for (let i = 0; i < N; i++) { const r = (i * 0.618) % 1, q = (i * 0.377) % 1, z = Math.min(83 + q * 9 + this.age * (0.1 + r * 0.14), 128), x = 10.5 + (r - 0.5) * (30 - Math.max(0, 12 - Math.abs(z - 97)) * 1.9) + Math.sin(this.age * 0.3 + i) * 0.5; o.position.set(x, LEVEL.sea + 0.1 + Math.sin(this.t * 1.4 + i) * 0.04, z); o.rotation.y = i + this.t * 0.1; o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); this.fleet.setMatrixAt(i, o.matrix); o.position.y += 0.03; o.updateMatrix(); this.halo.setMatrixAt(i, o.matrix); } this.fleet.instanceMatrix.needsUpdate = this.halo.instanceMatrix.needsUpdate = true;
  }
}
