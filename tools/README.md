# Dựng lại nhân vật

1. Cài `pip install bpy numpy scipy opencv-python-headless pillow ai-edge-litert`.
1b. Cài `npm i -D @gltf-transform/core @gltf-transform/extensions` (không lưu vào kho).
2. `src/rbx/` và `src/anims/`: lấy avatar và chuyển động từ Microsoft Rocketbox (giấy phép MIT). Các tên cần có nằm ở đầu `character_build.py`.
3. `ref/`: ảnh mẫu của chủ dự án, đặt tên `chinh-dien.png`, `ba-phan-tu.png`, `nghieng.png`, `toan-than.png`, `ngoi-ban.png`, `tong-hop.png`. Ảnh gốc không đưa vào kho.
4. `work/mpw/mediapipe/modules/face_landmark/face_landmark.tflite`: lấy từ gói MediaPipe (Apache 2.0).
5. Chạy `bash tools/build.sh`.

`data/` chứa điểm mốc và viền mặt nghiêng đã đo. Có thể đổi thư mục bằng biến `CS_WORK`, `CS_SRC`, `CS_REF`.
