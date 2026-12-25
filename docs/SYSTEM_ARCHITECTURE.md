# Kiến trúc

Câu lệnh tiếng Việt → CommandParser → ActionQueue → CharacterController (máy trạng thái) → AnimationManager → FaceManager → Three.js

- Mỗi hành động là một Promise nhận `signal`; dừng hay nhường quyền chỉ cần đặt `signal.aborted`.
- ControlOwnership giữ quyền: trong Hybrid, chạm phím sẽ tạm dừng nhiệm vụ AI và hiện nút Tiếp tục, Hủy.
- Chân không trượt vì tốc độ di chuyển bằng đúng tốc độ gốc của motion capture.
- Đang ngồi xuống hoặc đứng lên thì làm trọn động tác rồi mới dừng, để không kẹt giữa tư thế.
- Mọi thứ chạy trong trình duyệt, không có backend.
