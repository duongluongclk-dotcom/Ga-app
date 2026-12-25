# App Tiểu khí hậu (Ga-app) — luật cho phiên sửa mã
- Kho CÔNG KHAI: không số liệu trại thật, tọa độ, tên trại/khu, email, thông số nhà thật. Ca kiểm dùng chuồng giả định (S2 14×90×2 m).
- Lõi `climate-core.js` thuần (số vào → số ra), có VERSION + mã kiểm; dùng chung với SmartPoultry, không sửa lệch. Sửa lõi ở file này rồi chạy `node tools/build.js` để nhúng vào index.html — không sửa lõi trong index.html.
- Màn hình không tự tính lại; thiếu số → "chưa có thông số / chưa đủ số", không dùng số mặc định như số thật.
- Gọi mạng có hạn thời gian; mất mạng ≠ navigator.onLine → gọi thử máy chủ trước khi tải lại.
- Sau await: dùng giá trị chụp lúc bấm + vé, không đọc lại chuồng/hồ sơ đang mở.
- Chữ từ dữ liệu luôn qua esc() trước khi vào innerHTML. Hộp hỏi / câu báo lớp trên cùng.
- Chú thích // chỉ trên dòng riêng hoặc sau câu lệnh đã đóng (tools/kiem-chu-thich.js chặn).
- localStorage cho cấu hình, kèm số phiên bản cấu trúc; KHÔNG lưu thời tiết (luôn lấy GPS thời gian thực qua Open-Meteo). Ngoại lệ duy nhất (anh duyệt 24/12, 14.96): lịch sử lượt kiểm `khga_v2_lich_su` (tóm tắt, 30 lượt/chuồng, kèm số ngoài "lúc đo") — chỉ để xem lại / xuất file, phần tính (`compute`) không bao giờ đọc.
- Bộ giữ app (sw.js) đổi tên CACHE mỗi lần phát hành; hiện số phiên bản trong app.
- Khoá kết quả trước khi đổi công thức; đổi công thức mà ca kịch bản vàng đổi thì giải thích từng ca, anh Dương duyệt mốc mới.
Bề mặt lõi cho SmartPoultry + bộ mã + quy ước đổi phiên bản: `HOP-DONG-LOI.md` — đổi lõi phải cập nhật hợp đồng (nhật ký đổi).
Thứ tự kiểm: `node test/test.js` (kiểm nhanh → lõi một nguồn → khoá đợt 1 → bảng kịch bản vàng v4.5 → đối chiếu Python → lõi cảm biến + ca vàng chuỗi giờ `golden_cam_bien_v2`) → CI → soát độc lập.
Nhánh: làm ở `dev`; nhánh `main` chỉ nhận bản CI xanh + anh đã kiểm trên điện thoại (GitHub Pages lên web ngay).
Soát: Chặn/Nên sửa cần kịch bản ở trại + hậu quả + bài kiểm đỏ; tối đa 3 vòng; gợi ý không đánh số.
Nguồn luật: hồ sơ kỹ thuật mục 14.53–14.109 (ở Project, không ở kho). Bảng kịch bản vàng hiện hành: v4.5 (`test/fixtures/golden_v4_5.json`, 24 ca; v4–v4.4 giữ để đối chiếu). Bảng chuẩn luật – tham số: `LUAT-THAM-SO.md`.
