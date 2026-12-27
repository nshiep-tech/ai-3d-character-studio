// Quản lý module: định danh, hộp bao, vị trí, điểm nối, va chạm, trạng thái nạp và hiển thị. Nội thất chỉ nạp khi người đi tới gần.
import * as THREE from 'three';
import { MODULES, toWorld, toWorldRect } from './layout.js';

/** Module có nội thất riêng. Module mới chỉ cần thêm một mục ở layout.MODULES và một bộ nối ở đây. */
const LOADERS = {
  bedroom: () => import('./modules/bedroom.js'),
  classroom: () => import('./modules/classroom.js'),
  auditorium: () => import('./modules/auditorium.js'),
};

/** Giải phóng mọi hình khối, vật liệu, ảnh và khung vẽ nằm trong danh sách. */
export function release(roots) {
  const seen = new Set(), go = (v, deep) => {
    if (!v || typeof v !== 'object' || seen.has(v) || deep > 4) return; seen.add(v);
    if (v.isObject3D) return v.traverse(o => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => go(m, 0)); if (o.isInstancedMesh || o.isReflector) o.dispose(); });
    if (v.isTexture || v.isRenderTarget) return v.dispose();
    if (v.isMaterial) { for (const k of Object.values(v)) if (k?.isTexture) go(k, deep); go(v.uniforms, deep + 1); return v.dispose(); }
    if (v.constructor === Object) for (const k of Object.values(v)) go(k?.value ?? k, deep + 1);
  };
  roots.forEach(v => go(v, 0));
}

export class ModuleManager {
  constructor({ scene, nav, url, onChange, warm }) {
    Object.assign(this, { scene, nav, url, onChange, warm });
    this.items = MODULES.map(def => {
      const rect = toWorldRect(def, def.local.x, def.local.z), y = def.position[1];
      const m = { def, id: def.id, status: LOADERS[def.id] ? 'unloaded' : 'ready', visible: false, api: null, states: { ...def.states }, sig: '',
        bbox: new THREE.Box3(new THREE.Vector3(rect.x[0], y + def.local.y[0], rect.z[0]), new THREE.Vector3(rect.x[1], y + def.local.y[1], rect.z[1])),
        connectors: def.connectors.map(c => ({ ...c, world: toWorld(def, ...c.local) })) };
      this._collide(m); return m;
    });
  }
  get(id) { return this.items.find(m => m.id === id); }
  stateOf(box) { return this.get(box.owner)?.states[box.when.split(':')[0]]; }
  /** Vỏ nhà luôn chắn; đồ đạc thêm vào sau khi module nạp xong. */
  _collide(m) {
    const d = m.def, y = d.position[1], place = b => ({ ...toWorldRect(d, b.x, b.z), y: [y + b.y[0], y + b.y[1]], when: b.when, owner: d.id });
    this.nav.setGroup(d.id, [...d.colliders, ...(m.api?.boxes() ?? [])].map(place), d.floors.map(f => ({ ...toWorldRect(d, f.x, f.z), y: y + f.y })));
  }
  async load(m, time) {
    if (m.status !== 'unloaded') return m.ready;
    m.status = 'loading'; this.onChange?.(m);
    return (m.ready = (async () => {
      try {
        const api = await (await LOADERS[m.id]()).load({ url: this.url, progress: () => {} }), g = new THREE.Group();
        g.name = 'module:' + m.id; g.position.set(...m.def.position); g.rotation.y = m.def.rotationY * Math.PI / 180; g.add(api.group);
        g.updateMatrixWorld(true); api.setTime(time(), true); await this.warm?.(g); this.scene.add(g); Object.assign(m, { api, group: g, status: 'ready', visible: true }); api.setTime(time(), true);
        for (const it of api.interactions()) if (m.kept && m.kept[it.id] !== undefined && m.kept[it.id] !== it.on) it.act({ pos: { x: 99, z: 99 } }); // cửa, đèn như lúc rời đi
        Object.assign(m.states, api.state()); this._collide(m);
      } catch (e) { console.error(e); m.status = 'error'; }
      this.onChange?.(m);
    })());
  }
  /** Đi xa hẳn thì trả lại bộ nhớ; quay lại sẽ nạp từ bộ nhớ đệm của trình duyệt. */
  unload(m) {
    if (m.status !== 'ready' || !m.api) return; m.kept = Object.fromEntries(m.api.interactions().map(i => [i.id, i.on])); release([m.group, ...(m.api.extra?.() ?? [])]);
    m.group.removeFromParent(); Object.assign(m, { api: null, group: null, visible: false, status: 'unloaded', ready: null }); this._collide(m); this.onChange?.(m);
  }
  /** Khoảng cách trên mặt đất từ người tới hộp bao của module. */
  distance(m, x, z) { return Math.hypot(Math.max(m.bbox.min.x - x, 0, x - m.bbox.max.x), Math.max(m.bbox.min.z - z, 0, z - m.bbox.max.z)); }
  inside(x, z) { return this.items.find(m => m.def.footprint && x > m.bbox.min.x && x < m.bbox.max.x && z > m.bbox.min.z && z < m.bbox.max.z) ?? null; }
  /** Toạ độ thế giới sang toạ độ trong module. */
  local(m, x, z) { const g = m.def, dx = x - g.position[0], dz = z - g.position[2], a = g.rotationY * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  interactions(x, z) {
    const out = [];
    for (const m of this.items) if (m.api && m.visible && this.distance(m, x, z) < 3) for (const it of m.api.interactions()) { const [wx, wz] = toWorld(m.def, ...it.at), d = Math.hypot(wx - x, wz - z); if (d < it.reach) out.push({ ...it, d, module: m }); }
    return out.sort((a, b) => a.d - b.d);
  }
  interact(it, actor) {
    const m = it.module, ok = it.act({ pos: this.local(m, actor.x, actor.z) });
    if (ok) { Object.assign(m.states, m.api.state()); this._collide(m); }
    return ok;
  }
  /** Đưa cửa, đèn về trạng thái chung của phòng nhiều người. want: { 'bedroom.door': 1 }. */
  sync(want) {
    for (const m of this.items) if (m.api) for (const it of m.api.interactions()) { const w = want[`${m.id}.${it.id}`]; if (w !== undefined && !!w !== it.on && it.act({ pos: { x: 99, z: 99 } })) { Object.assign(m.states, m.api.state()); this._collide(m); } }
  }
  setTime(t) { for (const m of this.items) m.api?.setTime(t, false); }
  update(dt, x, z, ctx, time) {
    for (const m of this.items) {
      if (!LOADERS[m.id]) continue; const d = this.distance(m, x, z);
      if (d < m.def.loadRadius && m.status === 'unloaded') this.load(m, time);
      if (m.status === 'ready') { const vis = m.visible ? d < m.def.unloadRadius : d < m.def.loadRadius; if (vis !== m.visible) { m.visible = m.group.visible = vis; this.onChange?.(m); } if (vis) m.api.tick(dt, ctx); else if (d > m.def.unloadRadius + 18) this.unload(m); }
    }
  }
}
