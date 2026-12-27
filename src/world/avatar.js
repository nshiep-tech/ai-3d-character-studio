// Một nhân vật trong thế giới: mình hoặc khách. Dùng lại mô hình, tủ đồ và hoạt ảnh của studio.
import { loadAnime } from '../character/AnimeLoader.js';
import { AnimeWardrobe } from '../character/AnimeWardrobe.js';
import { AnimationManager } from '../character/AnimationManager.js';
import { unpackWear } from '../online/shared/protocol.ts';

const SPEED = { Walk: 1.214, Run: 2.269 }; // tốc độ gốc của hai hoạt ảnh (tools/loco.json)
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d);
/** Bộ đồ đang dùng ở studio, để sang thế giới vẫn là nhân vật ấy. */
export const savedWear = () => { try { return JSON.parse(localStorage.getItem('a3cs-wear-anime')) ?? {}; } catch { return {}; } };
export const saveWear = w => { try { localStorage.setItem('a3cs-wear-anime', JSON.stringify(w)); } catch { /* chế độ riêng tư */ } };

export class Avatar {
  static async make(url) { return new Avatar(await loadAnime(url('models/anime.glb'), () => {}), url); }
  constructor(asset, url) {
    this.asset = asset; this.root = asset.root; this.bones = asset.bones; this.heading = 0; this.wearing = {};
    this.anim = new AnimationManager(asset.root, asset.clips); this.anim.play('Idle'); this.ward = new AnimeWardrobe(asset, this, url);
  }
  /** Mặc đồ: đối tượng, hoặc chuỗi nhận từ phòng chung. */
  async wear(w) {
    if (typeof w === 'string') w = unpackWear(w); const o = this.asset.outfit, skirt = hex(w.skirt, '#3b3e4c');
    this.wearing = { ...w, shirt: hex(w.shirt, '#fafaff'), skirt }; o.cShirt.value.set(this.wearing.shirt); o.cSkirt.value.set(skirt); this.asset.tint.bow.value.set(skirt);
    return this.ward.apply(w);
  }
  get packed() { return { ...this.ward.now, shirt: this.wearing.shirt, skirt: this.wearing.skirt }; }
  /** Đặt chỗ và chạy động tác theo tốc độ đi (m/s). */
  place(dt, x, y, z, heading, speed) {
    const clip = speed < 0.15 ? 'Idle' : speed > 2 ? 'Run' : 'Walk', p = this.root.position, dy = y - p.y;
    this.anim.play(clip, { fade: 0.25, speed: clip === 'Idle' ? 1 : speed / SPEED[clip] }); this.anim.update(dt); this.heading = heading;
    p.x = x; p.z = z; p.y += dy * (Math.abs(dy) > 1 ? 1 : 1 - Math.exp(-dt * 16)); this.root.rotation.y = heading;
    this.asset.phys.update(dt); if (this.ward.now.who !== 'linh') this.costume?.update(dt, clip, 0);
  }
  get speed() { const a = this.anim, s = SPEED[a.name]; return s ? s * a.current.timeScale : 0; }
  dispose() { this.anim.mixer.stopAllAction(); this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => m.dispose()); }); }
}
