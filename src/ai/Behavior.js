// Cây hành vi: quyết định nhân vật tự làm gì, xét ưu tiên từ trên xuống. Chạy hoàn toàn trên máy, không gọi Gemini.
import { BehaviourTree, State } from 'mistreevous';
import { BED } from '../environment/Space.js';
/** Các nhánh theo thứ tự ưu tiên, dùng để hiện trong mục Cài đặt. */
export const BRANCHES = [['yield', 'Nhường khi bạn điều khiển hoặc ra lệnh'], ['attend', 'Chú ý bạn khi đang trò chuyện'], ['home', 'Đứng lâu thì tìm chỗ ngồi'], ['break', 'Ngồi lâu thì đứng dậy đi lại'], ['small', 'Rảnh thì làm việc nhỏ hợp với chỗ đang ở']];
export const TREE = `
root {
  selector {
    sequence { condition [Occupied] action [Yield] }
    sequence { condition [Engaged] action [Attend] }
    selector while(AtLeisure) {
      sequence { condition [StoodLong] action [Because, "home", "đứng lâu nên tìm chỗ ngồi"] action [Do, "sit"] }
      sequence { condition [SatLong] action [Because, "break", "ngồi lâu nên đứng dậy vươn vai"] action [Do, "stand"] action [Do, "stretch"] branch [Stroll] }
      sequence { condition [Lying] wait [25000, 50000] action [Because, "small", "nghỉ đủ rồi nên ngồi dậy"] action [Do, "sit"] wait [3000] }
      sequence { condition [OnBed] branch [AtBed] wait [6000, 12000] }
      sequence { condition [Seated] branch [AtDesk] wait [5000, 11000] }
      sequence { condition [Standing] branch [OnFeet] wait [4000, 9000] }
      wait [1000]
    }
  }
}
root [AtBed] {
  selector {
    sequence { condition [Late] condition [Chance, 0.5] action [Because, "small", "khuya rồi nên nằm nghỉ"] action [Do, "lie"] }
    lotto [3, 2, 2] {
      sequence { action [Because, "small", "tựa giường đọc sách"] action [Do, "read"] }
      sequence { action [Because, "small", "nằm nghỉ một chút"] action [Do, "lie"] }
      sequence { action [Because, "small", "ngồi nhìn quanh phòng"] action [Gaze, "right", 3] action [Gaze, "left", 3] }
    }
    wait [500]
  }
}
root [AtDesk] {
  selector {
    sequence { condition [Late] condition [Chance, 0.14] action [Because, "small", "khuya rồi nên buồn ngủ"] action [Do, "SitYawn"] }
    lotto [4, 3, 3, 2, 2] {
      sequence { action [Because, "small", "đang nghĩ bài"] action [Do, "sitThink"] }
      sequence { action [Because, "small", "chống cằm nghỉ một chút"] action [Do, "chin"] }
      sequence { action [Because, "small", "nhìn ra cửa sổ"] action [Gaze, "left", 3] action [Do, "sit"] }
      sequence { action [Because, "small", "vuốt lại tóc"] action [Do, "SitHair"] }
      sequence { action [Because, "small", "nhìn quanh phòng"] action [Do, "SitLook"] }
    }
    wait [500]
  }
}
root [OnFeet] {
  selector {
    sequence { condition [Late] condition [Chance, 0.12] action [Because, "small", "khuya rồi nên buồn ngủ"] action [Do, "Yawn"] }
    sequence { condition [Chance, 0.4] branch [Stroll] }
    lotto [3, 3, 2, 2, 2] {
      sequence { action [Because, "small", "vuốt lại tóc"] action [Do, "TouchHair"] }
      sequence { action [Because, "small", "nhìn quanh phòng"] action [Do, "Look2"] }
      sequence { action [Because, "small", "xoay cổ cho đỡ mỏi"] action [Do, "RollHead"] }
      sequence { action [Because, "small", "thả lỏng tay"] action [Do, "ShakeArms"] }
      sequence { action [Because, "small", "đứng chờ bạn"] action [Do, "Wait2"] }
    }
    wait [500]
  }
}
root [Stroll] {
  sequence {
    action [PickPlace]
    action [Go]
    selector {
      sequence { condition [At, "window"] action [Because, "small", "đứng ngắm cảnh ngoài cửa sổ"] action [Away, 5] action [Do, "stretch"] }
      sequence { condition [At, "shelf"] action [Because, "small", "đang chọn sách"] action [Away, 3] action [Do, "think"] action [Do, "nod"] }
      sequence { condition [At, "board"] action [Because, "small", "xem lại bài trên bảng"] action [Away, 3] action [Do, "present"] }
      sequence { condition [At, "plant"] action [Because, "small", "ngắm cây xanh"] action [Gaze, "down", 3] action [Mood, "joy"] }
      sequence { condition [At, "mirror"] action [Because, "small", "soi gương, sửa lại tóc"] action [Away, 2] action [Do, "TouchHair"] action [Mood, "joy"] }
      sequence { condition [At, "wardrobe"] action [Because, "small", "mở tủ chọn đồ"] action [Do, "closetOpen"] action [Away, 3] action [Do, "think"] action [Do, "closetShut"] }
      sequence { condition [At, "bed"] action [Because, "small", "ngồi giường nghỉ một chút"] action [Do, "sit"] }
      wait [800]
    }
    action [Do, "faceCam"]
  }
}`;
const JOB = { read: { type: 'lie', read: true }, closetOpen: { type: 'closet', on: true }, closetShut: { type: 'closet', on: false } };
const NAME = BED ? { window: 'ra cửa sổ', shelf: 'tới kệ sách', mirror: 'tới gương', wardrobe: 'tới tủ áo', bed: 'về giường', plant: 'tới chậu cây', center: 'ra giữa phòng' } : { window: 'ra cửa sổ', shelf: 'tới kệ sách', board: 'lên bảng', plant: 'tới chậu cây', center: 'ra giữa phòng' };
/**
 * world cung cấp: free() (được tự hoạt động), occupied() (người đang điều khiển, đang có lệnh, đang sắp phòng),
 * state() ('seated' | 'stand' | khác), start(list) giao việc, job() ('run' | 'done' | 'fail'), drop() bỏ việc đang tự làm,
 * has(clip), gone(place), facing() (đang quay về phía người xem), hour(), mood(m), why(nhánh, lý do).
 */
export class Behavior {
  constructor(world, { random = Math.random } = {}) {
    this.w = world; this.rnd = random; this.dt = 0; this.acc = 0; this.talk = 0; this.stood = 0; this.sat = 0; this.limit = 100; this.visits = []; this.target = null; this.at = null; this.doing = null; this.back = false; const T = this, W = world, S = State;
    /** Giao một việc và chờ xong; việc không có động tác thì bỏ qua nhẹ nhàng. */
    const run = (key, list) => { if (T.doing !== key) { T.doing = key; W.start(list); return S.RUNNING; } const j = W.job(); if (j === 'run') return S.RUNNING; T.doing = null; return j === 'done' ? S.SUCCEEDED : S.FAILED; };
    const clip = n => /^[A-Z]/.test(n);
    this.agent = {
      Occupied: () => W.occupied(), Engaged: () => T.talk < 18 || T.back, AtLeisure: () => W.free() && T.talk >= 18 && !T.back, Seated: () => W.state() === 'seated', Lying: () => W.state() === 'lying', OnBed: () => W.state() === 'seated' && W.seat?.() === 'bed', Standing: () => W.state() === 'stand',
      StoodLong: () => W.state() === 'stand' && T.stood > T.limit, SatLong: () => W.state() === 'seated' && T.sat > T.limit, Late: () => { const h = W.hour(); return h >= 22 || h < 5; }, Chance: p => T.rnd() < p, At: p => T.at === p,
      Because: (b, why) => { W.why(b, why); return S.SUCCEEDED; },
      Yield: () => { T.leave(); W.why('yield', 'đang làm theo bạn'); return W.occupied() ? S.RUNNING : S.SUCCEEDED; },
      Attend: () => {
        if (W.occupied()) { T.leave(); return S.FAILED; } W.why('attend', T.back ? 'bạn vừa quay lại' : 'đang chú ý bạn');
        if (T.doing === 'attend') { if (W.job() === 'run') return S.RUNNING; T.doing = null; T.back = false; }
        if (W.free()) { if (T.back) { T.doing = 'attend'; W.start([...(W.state() === 'stand' && !W.facing() ? [{ type: 'faceCam' }] : []), { type: 'wave', soft: true }]); return S.RUNNING; } if (W.state() === 'stand' && !W.facing()) { T.doing = 'attend'; W.start([{ type: 'faceCam' }]); return S.RUNNING; } }
        return T.talk < 18 ? S.RUNNING : S.SUCCEEDED;
      },
      Do: n => (clip(n) && !W.has(n) ? S.FAILED : run('do:' + n, [JOB[n] ?? (clip(n) ? { type: 'clip', name: n } : { type: n })])),
      Gaze: (dir, s) => run('gaze', [{ type: 'look', dir }, { type: 'pause', s }]), Away: s => run('away', [{ type: 'away', s }]), Mood: m => { W.mood(m); return S.SUCCEEDED; },
      PickPlace: () => { const l = Object.keys(NAME).filter(p => !W.gone(p) && !T.visits.includes(p)); if (!l.length) return S.FAILED; T.target = l[Math.floor(T.rnd() * l.length)]; T.visits.push(T.target); if (T.visits.length > 2) T.visits.shift(); W.why('small', `đi dạo ${NAME[T.target]}`); return S.SUCCEEDED; },
      Go: () => { const r = run('go:' + T.target, [{ type: 'goto', place: T.target }]); if (r === S.SUCCEEDED) T.at = T.target; return r; },
    };
    this.tree = new BehaviourTree(TREE, this.agent, { random, getDeltaTime: () => this.dt });
  }
  /** Người dùng vừa trò chuyện hoặc chạm vào. */
  noticed() { this.talk = 0; }
  /** Người dùng quay lại sau khi rời trang lâu. */
  returned() { this.back = true; this.talk = 0; }
  leave() { if (this.doing) { this.w.drop(); this.doing = null; } }
  update(dt) {
    this.talk += dt; const s = this.w.state(); this.stood = s === 'seated' ? 0 : this.stood + dt; this.sat = s === 'seated' ? this.sat + dt : 0; if (s === 'loco' && !this.doing) this.at = null;
    if (s !== this.prev) { if (s === 'seated') this.at = 'seat'; if (s === 'seated' || this.prev === 'seated') this.limit = 90 + this.rnd() * 60; this.prev = s; }
    if ((this.acc += dt) < 0.2) return; this.dt = this.acc; this.acc = 0;
    if (this.doing && !this.w.free()) { this.leave(); this.tree.reset(); } // bị ngắt: bỏ việc dở, xét lại cây từ đầu
    this.tree.step();
  }
}
