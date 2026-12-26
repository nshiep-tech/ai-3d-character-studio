// Căn phòng đang mở: 'class' (lớp học) hoặc 'bedroom' (phòng ngủ). Đổi phòng thì nạp lại trang để giải phóng bộ nhớ đồ họa của phòng cũ.
import * as C from './Classroom.js'; import * as B from './BedroomPlan.js';
export const SPACES = [['class', 'Lớp học'], ['bedroom', 'Phòng ngủ']];
const get = () => { try { const q = new URLSearchParams(location.search).get('space') ?? localStorage.getItem('a3cs-space'); return SPACES.some(s => s[0] === q) ? q : 'class'; } catch { return 'class'; } };
export const SPACE = get(), BED = SPACE === 'bedroom', { ROOM, SEAT, PLACES } = BED ? B : C;
export const SEATS = BED ? B.SEATS : { desk: C.SEAT }, LIE = BED ? B.LIE : null, WALL = BED ? B.WALL : [], KEEP = BED ? [B.DOOR.keep] : [], CAM = BED ? B.CAM : C.ROOM, SHOTS = BED ? B.SHOTS : [], EXIT = BED ? B.DOOR : C.DOOR;
/** Điểm trên đường kéo ghế: s mét tính từ chỗ đứng theo hướng ngồi. */
export const seatAt = (seat, s = 0) => ({ x: seat.x + Math.sin(seat.heading) * s, z: seat.standZ + Math.cos(seat.heading) * s });
