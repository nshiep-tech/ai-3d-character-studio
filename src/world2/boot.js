// Hiện màn chờ trước rồi mới tải 3D. Lỗi nào cũng hiện ra màn hình.
import '../core/NoPageZoom.js'; import '@fontsource/be-vietnam-pro/400.css'; import '@fontsource/be-vietnam-pro/600.css'; import '../world/style.css'; import './style.css';
const fail = e => { const box = document.getElementById('load'); if (!box || box.hidden) return; box.innerHTML = '<b>Chưa mở được Thành phố</b><p></p><p><a href="?nhe=1">Mở bản nhẹ</a> hoặc <a href="./the-gioi.html">về hòn đảo</a></p>'; box.children[1].textContent = String(e?.message ?? e); };
addEventListener('error', e => e.message && fail(e.message)); addEventListener('unhandledrejection', e => fail(e.reason));
requestAnimationFrame(() => setTimeout(() => import('./main.js').then(m => m.start()).catch(e => { console.error(e); fail(/WebGL/i.test(e.message) ? 'Trình duyệt chưa bật WebGL 2. Hãy thử Chrome hoặc Safari.' : e); }), 60));
