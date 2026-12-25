// Hàng đợi nhiệm vụ AI: chạy tuần tự từng ý định, có tạm dừng, tiếp tục, hủy.
// run(intent, signal) phải trả về Promise; ném lỗi khi thất bại; signal.aborted khi bị ngắt.
export class ActionQueue {
  constructor(run, onChange = () => {}) { this.run = run; this.onChange = onChange; this.items = []; this.current = null; this.state = 'idle'; this.signal = null; }
  push(list) { this.items.push(...list); if (this.state === 'idle') this._next(); else this.onChange(this); }
  replace(list) { this.cancel(true); this.items = [...list]; this._next(); }
  async _next() {
    const it = this.items.shift();
    if (!it) { this.current = null; this.state = 'idle'; this.onChange(this); return; }
    this.current = it; this.state = 'running'; const signal = this.signal = { aborted: false }; this.onChange(this);
    let error = null;
    try { await this.run(it, signal); } catch (e) { error = e; }
    if (signal.aborted) return;
    if (error) { this.items = []; this.current = null; this.state = 'idle'; this.onChange(this, error); return; }
    this._next();
  }
  pause() { if (this.state !== 'running') return false; this.signal.aborted = true; this.items.unshift(this.current); this.current = null; this.state = 'paused'; this.onChange(this); return true; }
  resume() { if (this.state !== 'paused') return false; this._next(); return true; }
  cancel(silent) { if (this.signal) this.signal.aborted = true; this.items = []; this.current = null; this.state = 'idle'; if (!silent) this.onChange(this); }
}
