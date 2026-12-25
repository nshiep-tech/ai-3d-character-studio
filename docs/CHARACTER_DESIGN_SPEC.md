# Đặc tả nhân vật

- Nữ, Đông Á, 25 đến 30 tuổi, cao khoảng 1,7 m.
- Lưới: khoảng 31 nghìn tam giác. Texture tới 2048 px, nén WebP. 52 xương có hoạt ảnh, 24 biểu cảm.
- Trang phục: sơ mi trắng ngắn tay, nơ và váy xếp ly ca-rô navy, tất ngắn, giày trắng, vòng tay bạc.

## Pipeline (tools/)
1. `lm.py`, `rect.py`: đo 468 điểm mốc trên ảnh mẫu, nắn khuôn mặt về chính diện.
2. `character_textures.py`: da, sơ mi, ca-rô, sợi tóc.
3. `character_build.py` (Blender bpy 5.3): kéo lưới mặt khớp điểm mốc, dựng váy, nơ, tóc, chuyển motion capture, xuất GLB.
4. `face_tex.py`: chiếu màu khuôn mặt mẫu lên UV.
5. `gltf-transform`: resample, WebP, dedup, prune.

Đường dẫn trong script trỏ tới thư mục làm việc lúc dựng; cần sửa lại trước khi chạy trên máy khác.

| Clip | Nguồn Rocketbox |
|---|---|
| Idle, IdleLong | f_idle_breathe_01, f_idle_neutral_01 |
| Walk, Run | f_walk_neutral_01 (1,21 m/s), f_run_slow_01 (2,27 m/s) |
| SitDown, Sit, SitDesk, StandUp | f_sit_down_chair_01, f_sit_chair_breathe_01, f_sit_table_idle_neutral_01, f_sit_stand_up_chair_01 |
| Chin | f_sit_table_idle_neutral_01 cộng IK |
| Wave, Look, Talk | f_wave_01, f_idle_look_around_01, f_gestic_talk_neutral_01 |
