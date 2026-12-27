// Kiểu nhân vật: 'anime' (mặc định) hoặc 'real'. Đổi kiểu thì nạp lại trang vì hai kiểu dùng mô hình khác nhau.
export const LOOKS = [['anime', 'Anime'], ['real', 'Giống người thật']];
const get = () => { try { const q = new URLSearchParams(location.search).get('look') ?? localStorage.getItem('a3cs-look'); return LOOKS.some(l => l[0] === q) ? q : 'anime'; } catch { return 'real'; } };
export const LOOK = /the-gioi/.test(globalThis.location?.pathname ?? '') ? 'anime' : get(), ANIME = LOOK === 'anime';
