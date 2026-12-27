# Phòng thí nghiệm bộ não chung của cư dân

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên.

Một mạng nhỏ dùng chung cho mọi cư dân. Mạng chỉ chọn **đi đâu, làm gì**; đi đường, tránh vật cản, tư thế do mã thường của thế giới lo. Mỗi người khác nhau ở tính cách, sở thích, tuổi, nhu cầu, trí nhớ và quan hệ.

| Tệp | Việc |
|---|---|
| `sim.py` | Môi trường mô phỏng song song và ba luật đối chứng |
| `parallel_env.py` | Cùng môi trường, giao diện PettingZoo |
| `model.py`, `train.py` | Mạng, PPO, chín cấu hình (đủ, không GRU, MAPPO, sáu bản bỏ bớt) |
| `evaluate.py` | Chấm trên bản đồ chưa gặp, có điều kiện đạt đặt trước |
| `community.py` | Khảo sát cộng đồng 20 người: tình bạn, nhóm, tin lan |
| `report.py`, `export.py` | Vẽ hình, phim phát lại; xuất trọng số cho trang web |
| `make_notebook.py` | Gói tất cả thành sổ Kaggle |

Chạy: `python train.py full 0 300 ck`, `LIFE_TEST=70000 python evaluate.py ck ra`, `python export.py ket_qua/full_ban_0.pt ../public/models/brain.json ../tests/data/brain_mau.json`.

## Đã chỉnh gì sau khi xem các lần chấm thử

Các lần chấm thử dùng hạt giống 9000. Điều kiện đạt không đổi. Lần chấm trên Kaggle dùng hạt 70000 trở lên (không bản nào đạt). Bản học tiếp `full_ban` chọn trên hạt 40000, chấm chốt trên hạt 110000 (đạt). Học tiếp: `LIFE_PALS=.15 LIFE_GUIDE=.6 LIFE_INIT=ck/full python train.py full_ban 0 100 ck2`. Báo cáo: `docs/BAO_CAO_BO_NAO.md`.

- Trò chuyện chỉ tính khi có người cùng nói; đứng đợi một mình bị trừ điểm tăng dần.
- Mục tiêu mới bốc theo tính cách và sở thích.
- Đợi hai nhịp không ai tới thì hai tiếng sau mới ra lại. Quy tắc này nằm ở môi trường, áp cho mọi mô hình và cả luật viết tay.
- Trò chuyện mới thành bạn thân; cùng làm việc gần nhau thì thân chậm.
- Mỗi người có nhịp nhu cầu riêng, thay cho tuổi tác. Giới tính không phải đầu vào của mạng.

## Vì sao không dùng ONNX Runtime Web

Mạng chỉ vài lớp nhỏ, tệp trọng số khoảng 105 KB; `src/world/life/brain.js` tính thẳng bằng JavaScript và khớp PyTorch (có kiểm thử), khỏi tải thêm thư viện.

## Giới hạn

Thế giới mô phỏng là bản giản lược. Người ở đây là nhân vật trong trò chơi: kết quả nói về quy tắc của mô phỏng, không phải bằng chứng về người thật.
