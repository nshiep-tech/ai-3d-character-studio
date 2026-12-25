#!/usr/bin/env bash
# Dựng lại public/models/linh.glb. Xem tools/README.md để chuẩn bị nguồn.
set -e
cd "$(dirname "$0")"; T=$PWD; export CS_WORK=${CS_WORK:-$T/work} CS_SRC=${CS_SRC:-$T/src} CS_REF=${CS_REF:-$T/ref}
mkdir -p "$CS_WORK/tx2" "$CS_WORK/tex"; cp data/* "$CS_WORK/"; cd "$CS_WORK"
python3 "$T/rect.py"; python3 "$T/character_textures.py"; python3 "$T/photo_tex.py"; python3 "$T/character_build.py"
G="npx --yes @gltf-transform/cli"; $G resample raw2.glb a.glb; $G webp a.glb b2.glb --quality 88; $G dedup b2.glb b2.glb; $G prune b2.glb b2.glb
cp "$T/quant.mjs" "$T/../quant.tmp.mjs"; (cd "$T/.." && node quant.tmp.mjs "$CS_WORK/b2.glb"; rm -f quant.tmp.mjs)
cp b2.glb "$T/../public/models/linh.glb"; ls -la b2.glb
# Tủ đồ (tóc, áo, quần, kính, giày) dựng riêng, chỉ tải khi người dùng chọn. Không gộp vật liệu để giữ tên từng món.
WARD=1 python3 "$T/character_build.py"; $G dedup raw_w.glb w.glb --materials false; $G prune w.glb w.glb --keep-attributes true; $G quantize w.glb w.glb --quantize-weight 8
cp w.glb "$T/../public/models/tu-do.glb"; ls -la w.glb
