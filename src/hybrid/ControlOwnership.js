// Ai đang giữ quyền điều khiển nhân vật. Người luôn được ưu tiên trong Hybrid.
export class ControlOwnership {
  constructor(queue, onChange = () => {}) { this.queue = queue; this.mode = 'hybrid'; this.owner = 'none'; this.onChange = onChange; }
  setMode(m) { if (!['human', 'ai', 'hybrid'].includes(m)) throw new Error('Chế độ không hợp lệ'); this.mode = m; if (m === 'human') this.queue.cancel(); this.owner = 'none'; this.onChange(this); }
  /** Người bắt đầu điều khiển tay. Trả về false nếu chế độ hiện tại không cho phép. */
  humanInput() { if (this.mode === 'ai') return false; if (this.owner !== 'human') { this.queue.pause(); this.owner = 'human'; this.onChange(this); } return true; }
  humanRelease() { if (this.owner === 'human') { this.owner = 'none'; this.onChange(this); } }
  /** Có cho AI nhận lệnh không. */
  allowAI() { return this.mode !== 'human'; }
}
