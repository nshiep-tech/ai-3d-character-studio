// Tràn màn hình. Android và máy tính có lệnh toàn màn hình; Safari trên iPhone không có, chỉ tràn hết khi trang được thêm vào Màn hình chính.
const TOUCH = matchMedia('(pointer: coarse)').matches;
export const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const ask = () => { try { return Promise.resolve(document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); } catch { return Promise.resolve(); } };
/** Nút Toàn màn hình. */
export function toggleFull() { if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); else if (document.fullscreenEnabled) void ask(); else guide(); }
/** Gọi ngay trong cú chạm vào chơi: điện thoại nào cho phép thì tràn màn hình luôn. */
export function autoFull() { if (TOUCH && document.fullscreenEnabled && !document.fullscreenElement && !installed()) void ask(); }
function guide() {
  let d = document.getElementById('tran'); if (!d) {
    d = document.createElement('dialog'); d.id = 'tran'; d.setAttribute('aria-labelledby', 'tranh');
    d.innerHTML = `<h2 id="tranh">Tràn màn hình trên iPhone</h2><p>Safari luôn giữ thanh giờ và thanh địa chỉ. Thêm trang vào Màn hình chính thì cảnh phủ kín từ mép trên xuống mép dưới.</p><ol><li>Bấm nút <b>Chia sẻ</b> của Safari (ô vuông có mũi tên lên). Nếu chưa thấy, bấm nút ba chấm trước.</li><li>Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li><li>Mở biểu tượng <b>Thế giới anime</b> ngoài màn hình chính.</li></ol><button type="button" class="pri">Đã hiểu</button>`;
    d.querySelector('button').onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d);
  } d.showModal();
}
