# Module

| File | Trách nhiệm |
|---|---|
| core/Renderer.js | WebGL, ba mức đồ họa, hậu kỳ (AO, bloom) |
| core/CameraRig.js | Góc nhìn, bám theo, né tường, canh khung theo bảng điều khiển |
| core/Lighting.js | Ba cảnh sáng, đèn theo nhân vật, phản xạ |
| character/CharacterLoader.js | Nạp GLB, vật liệu da, tóc, vải |
| character/CharacterController.js | Trạng thái, đi, ngồi, đứng, cử chỉ |
| character/AnimationManager.js | Hòa trộn clip |
| character/FaceManager.js | Biểu cảm, chớp mắt, hướng nhìn, quán tính tóc |
| environment/Classroom.js | Lớp học, ghế trượt, điểm đến |
| environment/Navigation.js | Va chạm, A* |
| ai/CommandParser.js, ai/ActionQueue.js | Hiểu lệnh, hàng đợi |
| hybrid/ControlOwnership.js | Người, AI, Kết hợp |
| controls/ManualInput.js | Bàn phím, cần ảo, nhấp đôi lên sàn |
| ui/UI.js | Giao diện |

Gộp so với chỉ thị gốc để tránh module rỗng: StateMachine và BehaviorManager nằm trong CharacterController; EmergencyStop và TaskResume nằm trong ActionQueue.
