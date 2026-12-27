// Vẽ phông nhìn từ cửa sổ phòng ngủ (sky_d, sky_n) từ chính thế giới anime, để studio và thế giới thấy cùng một mặt biển.
// Chạy: npx vite preview --port 4173, rồi node tools/bedroom/canh-bien.cjs <thư mục xuất>; đổi sang webp bằng công cụ bất kỳ.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  await p.goto('http://localhost:4173/the-gioi.html'); await p.waitForFunction(() => window.__world, null, { timeout: 90000 });
  for (const [name, time] of [['sky_d', 'day'], ['sky_n', 'dusk']]) {
    const data = await p.evaluate(time => {
      const w = window.__world, { gl, scene, camera } = w, N = 32, W = 64, H = 1024, A = 2.62; gl.setAnimationLoop(null); w.setTime(time); w.teleport(-29, 76, 0); w.view(0, 0, 0, true); w.step(0.05); w.step(4);
      w.me.root.visible = false; gl.setPixelRatio(1); gl.setSize(W, H, false); camera.aspect = W / H; camera.fov = 2 * Math.atan(10.5 / 16) * 180 / Math.PI; camera.updateProjectionMatrix(); camera.position.set(-29, -1.2, 76);
      const c = document.createElement('canvas'); c.width = N * W; c.height = H; const g = c.getContext('2d');
      for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N - 0.5) * A; camera.lookAt(-29 - Math.sin(a), -1.2, 76 + Math.cos(a)); gl.render(scene, camera); g.drawImage(gl.domElement, i * W, 0, W, H); }
      return c.toDataURL('image/png');
    }, time);
    fs.writeFileSync(path.join(process.argv[2], name + '.png'), Buffer.from(data.split(',')[1], 'base64')); console.log(name);
  }
  await b.close();
})();
