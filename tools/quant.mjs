// Nén hoạt ảnh: quaternion float32 -> int16 chuẩn hoá (sai số < 0,004 độ)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]), done = new Set();
for (const a of d.getRoot().listAnimations()) for (const c of a.listChannels()) { if (c.getTargetPath() !== 'rotation') continue; const o = c.getSampler().getOutput(); if (done.has(o) || o.getComponentType() !== 5126) continue; done.add(o); o.setArray(Int16Array.from(o.getArray(), v => Math.round(Math.max(-1, Math.min(1, v)) * 32767))).setNormalized(true); }
await io.write(process.argv[2], d); console.log('nén', done.size);
