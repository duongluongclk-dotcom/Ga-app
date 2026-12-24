# Hợp đồng lõi `climate-core.js` (dùng chung Ga-app ↔ SmartPoultry)

Bản hợp đồng **1** · lõi **2026-12-24.2** · lập 24/12/2026. Kho công khai: không có số liệu trại thật.

## 1. Bề mặt ổn định (SmartPoultry được gọi)
`VERSION` · `house(p)` · `bird(d)` · `target(d, rh)` · `feel(T, v, d)` · `level(lech, d)` · `recommend(h, d, To, RHo)` · **`danhGiaCamBien(h, d, mau, opt)`** · **`tongHopNgay(ketQua)`**.
Mọi hàm khác là **nội bộ**: có thể đổi mà không báo.

Lõi **thuần**: số vào → số ra; không đọc giờ máy, không gọi mạng, không lưu, không chạm màn hình. Giờ luôn do **bên gọi truyền vào** (số ms kiểu `Date.getTime()`, lấy theo giờ của thiết bị / cổng cảm biến, không lấy giờ điện thoại). Lõi trả **mã**, không trả câu; bên gọi tự đổi mã thành câu.

## 2. `danhGiaCamBien(h, d, mau, opt)` — đánh giá 1 cửa sổ (30–60 phút)
**Đầu vào**
| Trường | Kiểu / đơn vị | Bắt buộc |
|---|---|---|
| `h` | kết quả `house(p)` (hoặc chính `p`) | có |
| `d` | ngày tuổi (số nguyên 1–56) | có |
| `mau[]` | `{ t, trong?: {T, RH, co2, nh3}, ngoai?: {T, RH}, tt? }` — t ms; T °C; RH %; co2, nh3 ppm | có (được rỗng) |
| `mau[].tt` | trạng thái thiết bị: `{ mode: 'toi_thieu'\|'chuyen_tiep'\|'tunnel', so_quat (số nguyên), hz?, T1?, T2?, suoi?, gian?, phun? }` | không |
| `opt.tu`, `opt.toi` | khung [tu, toi) ms. Bắt buộc khi không có mẫu | không |
| `opt.thoi_tiet[]` | `{ t, T, RH }` theo giờ (Open-Meteo), dự phòng khi không có cảm biến ngoài | không |
| `opt.noi_tiep` | `noi_tiep` của cửa sổ liền trước, để đếm thời gian kéo dài qua cửa sổ | không |
| `opt.lech_cam_bien` | `{ T, RH }` = số cảm biến − số Kestrel đo cạnh cảm biến; số dùng = số cảm biến − lệch | không |
| `opt.k` | hệ số gió tầm gà (mặc định 1) | không |
| `opt.chu_ky_s` | chu kỳ gửi số (giây); mặc định lấy trung vị khoảng cách mẫu, không có thì 300 | không |

**Đầu ra**
- `phien_ban`, `tuoi`, `tu_gio`, `toi_gio`.
- `uoc_tinh`: true khi không có số nhiệt + ẩm trong chuồng; nhiệt khi đó lấy từ mô hình, coi như chạy đúng khuyến cáo.
- `du_so`: false khi không đánh giá được nhiệt; lý do nằm trong `ly_do`.
- `ly_do[]`, `chat_luong[] {truong, ly_do, so_mau}`.
- `khi {T, RH, co2, nh3}`: mỗi trường là `{tb, min, max}` hoặc null.
- `ngoai {T, RH, nguon: 'cam_bien'|'thoi_tiet'}` hoặc null.
- `nhiet {muc, phia, lech, lech_tb, co_so: 'cam_bien'|'mo_hinh'}` hoặc null.
- `phut`: số phút theo mức của nhiệt / co2 / nh3 / ẩm, cùng `co_so`, `uoc_tinh`, `thieu`.
- `phat_hien[]`, `khuyen_cao {che_do, Q, Q_thuc, quat, gian, suoi_kw, muc, lech}` hoặc null.
- `goi_y[]`, `noi_tiep`: lưu lại để truyền vào cửa sổ sau.

**Phát hiện** `{ ma, muc, tu_gio, toi_gio, keo_dai_phut, so_do, nguong, bao, bao_luc, dang_dien_ra, uoc_tinh }`
- Một chuỗi kéo dài khi mức còn ≥ 👁 và không mất số quá max(3 × chu kỳ, 15 phút).
- `so_do` là đỉnh của chuỗi (nhiệt: độ lệch °C; khí: ppm; ẩm: %).
- `nguong` là ngưỡng mà `so_do` đã vượt.
- **Báo** (`bao: true`, `bao_luc` = giờ đủ điều kiện), quy ước 24/12:
  - 🟠 kéo dài liên tục 30 phút;
  - 🔴 kéo dài liên tục 10 phút;
  - CO₂ ≥ 3.500 hoặc NH₃ ≥ 20 thì báo ngay.
- 👁 không bao giờ báo. Việc đếm thời gian kéo dài chỉ làm trong lõi.
- Chuỗi đã kết thúc khi mã không còn trong `noi_tiep` của cửa sổ sau.

**Luật đánh giá nhiệt**
- Nhiệt cảm nhận = nhiệt khí − hiệu ứng gió. Gió lấy theo `tt`: tunnel = lưu lượng / mặt cắt; tối thiểu và chuyển tiếp = 0.
- Không có `tt`: chỉ kết luận được phía **lạnh** (khí < mục tiêu −1, mã `lanh_chua_tru_gio`; gió chỉ làm lạnh thêm). Phía nóng thì báo `thieu_trang_thai_quat`, không báo nóng.
- `tt` sai (mode lạ, số quạt ngoài 0…số quạt chuồng, Hz ngoài 0–60) thì bỏ qua `tt` đó, ghi `trang_thai_sai`.

## 3. `tongHopNgay(ketQua[])` — tổng hợp từ các kết quả cửa sổ
Trả về:
- `so_cua_so`, `tu_gio`, `toi_gio`.
- `phut`: cộng dồn, thêm `khong_co_cua_so` (khoảng trống giữa các cửa sổ).
- `ty_le_trong_muc_tieu`: tính trên số phút đánh giá được.
- `lech {min, max}`, `khi {T {min, max}, co2_max, nh3_max}`.
- `suoi_kwh_uoc`: ước tính = kW khuyến cáo × giờ.
- `goi_y_phut {ma: phút}`.
- `phat_hien_bao[]`: các chuỗi đã báo, gộp theo mã + giờ bắt đầu; `dang_dien_ra` xét theo cửa sổ cuối.
- `ly_do[]`.

## 4. Bộ mã
- **Mức** `muc`: `trong_muc_tieu` · `theo_doi` 👁 · `can_chu_y` 🟠 · `khan` 🔴. **Phía** `phia`: `lanh` · `nong` · null.
- **Thang khí** (chốt 22/11): CO₂ 👁 2.500 · 🟠 3.000 · 🔴 3.500 ppm; NH₃ 🟠 10 · 🔴 20 ppm.
- **Thang ẩm** (gà > 7 ngày): 👁 > ẩm mục tiêu + 5 · 🟠 > ẩm mục tiêu + 10; ẩm mục tiêu tăng từ 60 lên 75% theo tuổi.
- **Mã phát hiện** `ma`: `nhiet_lanh` · `nhiet_nong` · `co2` · `nh3` · `am_cao`.
- **Lý do chưa đủ số / phải ước tính** `ly_do`: `khong_co_mau` · `thieu_khung_gio` · `thieu_so_trong` · `thieu_ngoai_troi` · `thieu_trang_thai_quat` · `trang_thai_sai` · `lanh_chua_tru_gio`.
- **Chất lượng số** (`chat_luong.ly_do`):
  - `ngoai_dai`: ngoài dải T −10…55 °C · RH 1…100 % · CO₂ 300…10.000 · NH₃ 0…100 ppm.
  - `so_cu`: mẫu hợp lệ cuối cùng cách cuối khung quá max(3 × chu kỳ, 15 phút).
  - `dung_yen`: cả bản ghi của nhóm giống hệt ≥ 30 phút và ≥ 6 mẫu.
  - Ba dải trên là quy ước 24/12, sẽ chỉnh theo thông số YF500.
  - Trường `truong`: `trong.T|RH|co2|nh3`, `ngoai.T|RH`.
- **Gợi ý** `goi_y` = `recommend().ghi_chu`:
  - Sưởi: `thieu_suoi`, `thieu_suoi_khong_tang_gio_am`, `thieu_suoi_tang_gio_am_mot_phan`, `chua_co_thong_so_suoi`.
  - Quạt: `quat_toi_thieu_qua_to`, `so_quat_nguyen_thieu_gio`, `so_quat_nguyen_thua_gio`.
  - Cửa vách: `thieu_cua_vach`, `thieu_cua_vach_so_thiet_ke`.
  - Gió qua giàn: `mo_them_gio_qua_gian`, `nua_quat_them_gio_qua_gian`, `nua_quat_dau_gian_lanh`.
  - Ẩm: `am_cao_do_thoi_tiet`, `am_cao_do_lam_mat`.
  - Dao động: `dao_dong_khi_vao`, `dao_dong_gian_ga_con_lap_phun_suong`.
  - Gà con, quản lý đàn: `ga_con_chay_tunnel_quay_um`, `kho_ga_con`, `quan_ly_dan_khi_nong`.

## 5. Ví dụ
```js
const C = require('./climate-core.js'), h = C.house({ heater: { kw: 40 } });
const r1 = C.danhGiaCamBien(h, 5, mau1, { tu: t0, toi: t0 + 30 * 60e3, thoi_tiet: gio });
const r2 = C.danhGiaCamBien(h, 5, mau2, { tu: t0 + 30 * 60e3, toi: t0 + 60 * 60e3, thoi_tiet: gio, noi_tiep: r1.noi_tiep });
const ngay = C.tongHopNgay([r1, r2 /* … các cửa sổ trong ngày */]);
// chưa có cảm biến (đợt B2): mau = [] → r.uoc_tinh = true, r.nhiet.co_so = 'mo_hinh'
```

## 6. Đổi phiên bản
- **Đổi lớn**: đổi tên hay kiểu trường, đổi ý nghĩa mã, bỏ mã. Phải ghi rõ trong VERSION và mục 7 dưới đây.
- **Đổi nhỏ**: thêm trường tùy chọn, thêm mã mới.
- Mỗi lần đổi đều chạy lại bảng vàng v4.3 (`test/fixtures/golden_v4_3.json`) và ca vàng chuỗi giờ (`test/fixtures/golden_cam_bien_v1.json`).
- SmartPoultry chỉ nhận bản có mã kiểm sha256 kèm bảng vàng xanh.

## 7. Nhật ký đổi
- **2026-12-24.2** (đổi nhỏ): thêm `danhGiaCamBien`, `tongHopNgay`. `recommend` không đổi, bảng vàng v4.3 giữ nguyên.
- Chưa làm (b2, chờ thông số YF500): đánh giá chi tiết theo chu kỳ hẹn giờ (T1/T2) và trạng thái quạt đọc từ cảm biến; trung bình nhiệt và đỉnh CO₂ theo từng chu kỳ.
