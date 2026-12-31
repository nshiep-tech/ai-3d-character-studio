// Safari trên iPhone bỏ qua user-scalable=no, nên chụm tay hoặc chạm đúp lên nút sẽ phóng to cả trang rồi kẹt.
// Chặn ở mọi chỗ; chụm tay trên khung 3D vẫn điều khiển máy quay vì phần đó dùng pointer events.
const stop = e => { if (e.cancelable) e.preventDefault(); }, opt = { passive: false, capture: true };
for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(t, stop, opt);
document.addEventListener('touchmove', e => { if (e.touches.length > 1) stop(e); }, opt);
