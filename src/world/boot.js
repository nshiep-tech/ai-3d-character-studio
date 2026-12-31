// Vẽ tiêu đề và ô "Đang dựng" trước, rồi mới tải phần 3D. Mọi lỗi đều hiện ra màn hình thay vì trang trắng.
import '../core/NoPageZoom.js'; import '@fontsource/be-vietnam-pro/400.css'; import '@fontsource/be-vietnam-pro/600.css'; import '../ui/together.css'; import './style.css'; import '@fontsource/mali/600.css'; import '@fontsource/mali/600-italic.css'; import './title/menu.css'; import { Title } from './title/menu.js';

const fail = e => { const box = document.getElementById('load'); if (!box || box.hidden) return; box.classList.remove('poster'); box.innerHTML = '<b>Chưa mở được thế giới</b><p></p><p><a href="?nhe=1">Mở bản nhẹ</a></p>'; box.children[1].textContent = String(e?.message ?? e); };
addEventListener('error', e => e.message && fail(e.message)); addEventListener('unhandledrejection', e => fail(e.reason));
const title = new Title();
requestAnimationFrame(() => setTimeout(() => import('./main.js').then(m => m.start(title)).catch(e => { console.error(e); fail(/WebGL/i.test(e.message) ? 'Trình duyệt chưa bật WebGL 2. Hãy thử Chrome hoặc Safari.' : e); }), 60));
