// Lịch của làng: bảy ngày một tuần, thứ Bảy và Chủ nhật được nghỉ. Thuần dữ liệu để kiểm thử đọc được.
export const WEEK = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
export const weekday = n => ((Math.floor(n) % 7) + 7) % 7;
/** Ngày thứ n (đếm từ 0, ngày 0 là thứ Hai) có được nghỉ không. */
export const isOff = n => weekday(n) > 4;
/** Ngày tự trôi: [giờ trời, tới phần nào của ngày làng]. Đêm ngắn hơn ngoài đời để không phải chờ lâu. */
const FLOW = [['dawn', 0.08], ['morning', 0.25], ['day', 0.5], ['afternoon', 0.64], ['sunset', 0.74], ['dusk', 0.83], ['night', 0.93], ['late', 1.0001]];
/** u: phần của ngày đã qua, 0 đến 1. Trả về [mã giờ trời, đã đi được bao nhiêu phần trong khoảng đó]. */
export function skyAt(u) { let a = 0; for (const [k, b] of FLOW) { if (u < b) return [k, (u - a) / (Math.min(1, b) - a)]; a = b; } return ['night', 1]; }
