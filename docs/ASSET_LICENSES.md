# Giấy phép tài nguyên

| Tài nguyên | Nguồn | Giấy phép |
|---|---|---|
| Nhân vật, texture, biểu cảm, motion capture | Microsoft Rocketbox (Sports_Female_02, Female_Adult_01, Female_Adult_02, 25 clip) | MIT, phải kèm thông báo bản quyền |
| Tóc, váy, nơ, tất, vòng tay, phù hiệu | Tự tạo | Của dự án |
| Lớp học, bàn ghế, cây, sách, texture sàn, gỗ, vườn | Tự tạo bằng mã | Của dự án |
| Be Vietnam Pro, Patrick Hand | Fontsource | SIL OFL 1.1 |
| Three.js | npm | MIT |

Toàn văn: `public/THIRD_PARTY_NOTICES.txt`. Không được xóa file này khi công khai.
Texture khuôn mặt lấy màu từ ảnh mẫu do chủ dự án cung cấp. Chủ dự án cần bảo đảm có quyền dùng ảnh đó trước khi công khai; nếu ảnh dựa trên người thật thì cần sự đồng ý của người đó.
Đo điểm mốc: mô hình MediaPipe Face Landmark (Apache 2.0), chỉ dùng lúc dựng, không có trong sản phẩm.

## Ảnh tham chiếu

Các ảnh mẫu do chủ dự án tạo bằng ChatGPT, không phải ảnh chụp người thật (theo xác nhận của chủ dự án). Màu da mặt, sợi tóc, mặt trước áo và phù hiệu trong texture được trích từ các ảnh này.

## Nhân vật anime (0.8.0)

| Thành phần | Nguồn | Giấy phép |
|---|---|---|
| Lưới, ảnh bề mặt, nét mặt | Mẫu VRoid Studio: Sendagaya Shino, Darkness Shibu, HairSample Female (ghi CC0 trong từng tệp) | CC0 1.0 |
| 63 động tác | Microsoft Rocketbox, chuyển sang bộ xương mới | MIT |
| Tô bóng MToon, xương lò xo | @pixiv/three-vrm | MIT |

Không dùng HY-Motion: giấy phép không cho trình chiếu kết quả ở EU, Anh và Hàn Quốc.

## Phòng ngủ (0.10.0)

| Thành phần | Nguồn | Giấy phép |
|---|---|---|
| Toàn bộ hình khối, texture, tranh treo, ánh sáng tính sẵn | Tự dựng cho dự án bằng Blender và Python; tranh Linh chụp từ nhân vật VRoid CC0 ở trên | Của dự án |
| Giải nén lưới meshopt, gương Reflector | three.js | MIT |

Blender (GPL) và Open Image Denoise (Apache 2.0) chỉ là công cụ lúc dựng, không nằm trong trang web.

## Nhiều người (0.11.0)

| Thành phần | Giấy phép |
|---|---|
| Colyseus (sdk, core, schema, ws-transport) | MIT |
| livekit-client, livekit-server-sdk | Apache 2.0 |

## Ngọc (0.13.0)

- `public/models/ngoc.glb`: rút gọn từ `nu-3.glb` của Interactive 3D Campus bằng `tools/ngoc/rut_gon.py`. Lưới nền VRoid CC0, chuyển động nền Microsoft Rocketbox (MIT), tóc, trang phục, kính, sách do dự án tự dựng. Chi tiết: `tools/ngoc/LICENSE.txt`.

## Giảng đường (trang thế giới)

`public/the-gioi/campus/*.glb` và `src/world/campus/*.json` lấy từ kho `nshiep-tech/interactive-3d-campus` (commit 5db0bce): giảng đường, ghế, bục, bảng và bản đồ campus 0.2.0. Tự tạo trong dự án đó, giấy phép CC0-1.0.

## Mặt nước (trang thế giới)

`src/world/waterworks.js` có phần phỏng theo CozyWater, giấy phép MIT:

> Copyright (c) 2026 Ohad Barzilay (Civax)
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Hai bản nhạc trong `src/world/music.js` do dự án tự soạn, tổng hợp bằng Web Audio.

## World 2 (thành phố anime Việt Nam)
- Địa hình, kiến trúc, cây, xe, mặt nước, âm thanh trong `src/world2/`: sinh bằng mã của dự án, không tải mô hình, ảnh hay tệp tiếng nào thêm.
- Nhân vật, lớp học, hội trường, phông chữ: dùng lại tài nguyên đã ghi ở trên.
- Ảnh chụp trường ICTU chỉ dùng để nhìn khi dựng, không có bản sao trong dự án. Tên trường và tên thư viện xuất hiện trên biển hiệu thuộc về nhà trường.
