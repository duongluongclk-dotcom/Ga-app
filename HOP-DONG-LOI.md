# Hợp đồng lõi `climate-core.js` (dùng chung Ga-app ↔ SmartPoultry)

Bản hợp đồng **1** · lõi **2027-01-02.1** · lập 24/12/2026, sửa 2/1/2027. Kho công khai: không có số liệu trại thật.

## 1. Bề mặt ổn định (SmartPoultry được gọi)
`VERSION` · `house(p)` (thêm `p.am_chuong` tùy chọn, mục 6e) · **`heSoAm(h, d)`** · **`heSoAmDo(h, d, To, RHo, Q, Tm, RHm)`** · `bird(d)` · `target(d, rh)` · `feel(T, v, d)` · `level(lech, d)` · `recommend(h, d, To, RHo)` · **`danhGiaCamBien(h, d, mau, opt)`** · **`tongHopNgay(ketQua)`** · **`amTuKhoUot(T, Tw, P)`** · **`gioiHan(h, d, To, RHo)`**.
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
| `opt.noi_tiep` | `noi_tiep` của cửa sổ liền trước (đếm kéo dài + cảm biến đứng qua cửa sổ). Bên gọi chỉ lưu và truyền lại, không đọc hay sửa bên trong | không |
| `opt.lech_cam_bien` | `{ T, RH }` = số cảm biến − số Kestrel đo cạnh cảm biến; số dùng = số cảm biến − lệch | không |
| `opt.k` | hệ số gió tầm gà (mặc định 1) | không |
| `opt.chu_ky_s` | chu kỳ gửi số (giây). Mặc định tính riêng từng chuỗi số: cần ít nhất 2 khoảng cách mới lấy trung vị (trung vị dưới), và không vượt chu kỳ của cửa sổ trước; chỉ có 1 khoảng thì tối đa 300 s; không có thì lấy chu kỳ cửa sổ trước, rồi mới tới 300 s. Mất số dài không làm chu kỳ dài ra; bản ghi tách trường không làm chu kỳ ngắn lại | không |

**Đầu ra**
- `phien_ban`, `tuoi`, `tu_gio`, `toi_gio`.
- `uoc_tinh`: true khi không có số nhiệt + ẩm trong chuồng; nhiệt khi đó lấy từ mô hình, coi như chạy đúng khuyến cáo.
- `du_so`: false khi không đánh giá được nhiệt; lý do nằm trong `ly_do`.
- `ly_do[]`, `chat_luong[] {truong, ly_do, so_mau}`. `thieu_so_trong` khi phần không có số nhiệt trong chuồng dài ít nhất 1 chu kỳ.
- `khi {T, RH, co2, nh3}`: mỗi trường là `{tb, min, max}` hoặc null.
- `ngoai {T, RH, nguon: 'cam_bien'|'thoi_tiet'}` hoặc null.
- `nhiet {muc, phia, lech, lech_tb, lech_min, lech_max, co_so: 'cam_bien'|'mo_hinh'}` hoặc null.
- `phut`: số phút theo mức của nhiệt / co2 / nh3 / ẩm, cùng `co_so`, `uoc_tinh`, `thieu`.
- `phat_hien[]`, `khuyen_cao {che_do, Q, Q_thuc, quat, gian, suoi_kw, muc, lech}` hoặc null.
- `goi_y[]`, `noi_tiep`: lưu lại để truyền vào cửa sổ sau.

**Phát hiện** `{ ma, muc, muc_cuoi, tu_gio, toi_gio, keo_dai_phut, so_do, nguong, bao, bao_luc, bao_luc_khan, dang_dien_ra, uoc_tinh }`
- Một chuỗi kéo dài khi mức còn ≥ 👁 và hai mẫu tính được liền nhau cách không quá max(3 × chu kỳ của chuỗi đó, 15 phút).
- Mẫu nhiệt "chưa tính" (hai cận chưa kết luận) không làm đứt chuỗi và không cộng vào thời gian kéo dài.
- Thời gian ≥ 🟠 / ≥ 🔴 cộng dồn liên tục; tụt dưới mức đó thì đếm lại từ 0.
- `muc` là mức cao nhất trong chuỗi, `muc_cuoi` là mức ở mẫu cuối.
- `uoc_tinh` của khí độc và ẩm luôn false (luôn là số đo).
- `so_do` là đỉnh của chuỗi (nhiệt: độ lệch °C; khí: ppm; ẩm: %).
- `nguong` là ngưỡng mà `so_do` đã vượt.
- **Báo** (`bao: true`, `bao_luc` = giờ đủ điều kiện), quy ước 24/12:
  - 🟠 kéo dài liên tục 30 phút;
  - 🔴 kéo dài liên tục 10 phút;
  - CO₂ ≥ 3.500 hoặc NH₃ ≥ 20 thì báo ngay.
- `bao_luc_khan` = giờ đủ điều kiện 🔴 (10 phút 🔴 hoặc báo ngay). Lên 🔴 sau khi đã báo 🟠 thì `bao_luc` giữ nguyên, `bao_luc_khan` có giờ mới: bên gọi gửi thêm tin 🔴.
- 👁 không bao giờ báo. Việc đếm thời gian kéo dài chỉ làm trong lõi.
- Chuỗi đã kết thúc khi mã không còn trong `noi_tiep` của cửa sổ sau.

**Luật đánh giá nhiệt**
- Nhiệt cảm nhận = nhiệt khí − hiệu ứng gió. Gió lấy theo `tt`: tunnel = lưu lượng / mặt cắt; tối thiểu và chuyển tiếp = 0.
- Thiếu `tt` hoặc thiếu ẩm thì lõi tính **cận trên / cận dưới** độ lệch. Gió nằm trong 0 … gió tunnel tối đa (đủ quạt 50 Hz). Ẩm chưa biết thì mục tiêu nằm trong khoảng từ mức ẩm 100% đến mức ẩm 30%.
  - Cận trên < −1: **lạnh ít nhất** ở mức đó (`lanh_chua_tru_gio`).
  - Cận dưới > vùng trên: **nóng ít nhất** ở mức đó (`nong_chua_biet_gio`; ví dụ mất điện mùa hè).
  - Cả hai cận nằm trong vùng: trong mục tiêu.
  - Còn lại: chưa tính (`thieu_trang_thai_quat` / `thieu_am_trong`), không báo.
- `tt` và ẩm giữ giá trị gần nhất trước đó, tối đa max(3 × chu kỳ, 15 phút), kể cả giá trị của cửa sổ trước (nhờ `noi_tiep`).
- Hồ sơ thiếu số quạt hoặc lưu lượng tunnel (`house().missing` có `quat.so_luong` / `quat.luu_luong_tunnel`):
  - cận gió không giới hạn (hiệu ứng gió tự kẹp trần 6°C);
  - có `tt` tunnel thì gió vẫn coi là chưa biết, tính theo cận, mã `thieu_thong_so_quat` (không dùng lưu lượng mặc định như số thật).
  - Muốn tính cảm nhận khi chạy tunnel, hồ sơ phải có số quạt và lưu lượng đo ở mặt quạt.
- Cảm biến ngoài trời đã cũ mà có thời tiết theo giờ thì dùng thời tiết.
- `tt` sai (mode lạ, số quạt ngoài 0…số quạt chuồng, Hz ngoài 0–60) thì bỏ qua `tt` đó, ghi `trang_thai_sai`.
- Không có nhiệt trong chuồng: dùng ước tính theo mô hình. Nếu mô hình cần sưởi mà hồ sơ chưa có kW máy sưởi thì không kết luận (`chua_co_thong_so_suoi`).

## 3. `tongHopNgay(ketQua[])` — tổng hợp từ các kết quả cửa sổ
Trả về:
- `so_cua_so`, `tu_gio`, `toi_gio`.
- `phut`: cộng dồn, thêm `khong_co_cua_so` (khoảng trống giữa các cửa sổ).
- Hai kết quả cùng giờ bắt đầu `tu_gio` (ví dụ tính lại khi số đến muộn, khung có thể dài hơn) thì giữ kết quả đứng sau trong danh sách. Cửa sổ chồng lên cửa sổ trước thì bỏ, ghi `cua_so_chong` vào `ly_do`.
- `ty_le_trong_muc_tieu {cam_bien, uoc_tinh}`: tính trên số phút đánh giá được, tách riêng số đo và ước tính.
- `lech {min, max}` (cực trị các mẫu), `khi {T {min, max}, co2_max, nh3_max}`.
- `suoi_kwh_uoc`: ước tính = kW khuyến cáo × giờ.
- `goi_y_phut {ma: phút}`.
- `phat_hien_bao[]`: các chuỗi đã báo, gộp theo mã + giờ bắt đầu; `dang_dien_ra` xét theo cửa sổ cuối.
- `ly_do[]`.

## 4. Bộ mã
- **Mức** `muc`: `trong_muc_tieu` · `theo_doi` 👁 · `can_chu_y` 🟠 · `khan` 🔴. **Phía** `phia`: `lanh` · `nong` · null.
- **Thang khí** (chốt 22/11): CO₂ 👁 2.500 · 🟠 3.000 · 🔴 3.500 ppm; NH₃ 🟠 10 · 🔴 20 ppm.
- **Thang ẩm** (gà > 7 ngày): 👁 > ẩm mục tiêu + 5 · 🟠 > ẩm mục tiêu + 10; ẩm mục tiêu tăng từ 60 lên 75% theo tuổi.
- **Mã phát hiện** `ma`: `nhiet_lanh` · `nhiet_nong` · `co2` · `nh3` · `am_cao`.
- **Lý do chưa đủ số / phải ước tính / tính theo cận** `ly_do`: `thieu_tuoi` · `khong_co_mau` · `thieu_khung_gio` · `thieu_so_trong` · `thieu_ngoai_troi` · `thieu_trang_thai_quat` · `thieu_am_trong` · `trang_thai_sai` · `lanh_chua_tru_gio` · `nong_chua_biet_gio` · `thieu_thong_so_quat` · `chua_co_thong_so_suoi`. Riêng `tongHopNgay` thêm `cua_so_chong`.
- **Chất lượng số** (`chat_luong.ly_do`):
  - `ngoai_dai` (bỏ mẫu): ngoài dải T −10…55 °C · RH 1…100 % · CO₂ 300…10.000 · NH₃ 0…100 ppm. Ẩm sau khi trừ lệch cảm biến được kẹp ≤ 100.
  - `so_cu` (chỉ đánh dấu): mẫu hợp lệ cuối cùng cách cuối khung quá max(3 × chu kỳ, 15 phút). Số trước đó vẫn dùng cho đoạn của nó, phần đuôi tính `thieu`, chuỗi kết thúc.
  - `dung_yen` (bỏ đúng đoạn đứng): đuôi các bản ghi có cùng bộ trường giống hệt ở mọi trường từ 30 phút trở lên, đếm nối qua cửa sổ. Bản ghi tách trường (T/RH riêng, CO₂ riêng) được xét theo từng bộ trường, và chỉ bỏ bản ghi của bộ trường đứng. Riêng bộ trường chỉ có NH₃ đứng ở 0 thì không coi là đứng (cảm biến khí ở mức sàn).
  - `truong` của `dung_yen` là bộ trường, ví dụ `trong:T,RH`.
  - Ba dải trên là quy ước 24/12, sẽ chỉnh theo thông số YF500.
  - Trường `truong`: `trong.T|RH|co2|nh3`, `ngoai.T|RH`.
- **Gợi ý** `goi_y` = `recommend().ghi_chu`:
  - Sưởi: `thieu_suoi`, `thieu_suoi_khong_tang_gio_am`, `thieu_suoi_tang_gio_am_mot_phan`, `chua_co_thong_so_suoi`.
  - Quạt: `quat_toi_thieu_qua_to`, `so_quat_nguyen_thieu_gio`, `so_quat_nguyen_thua_gio`.
  - Cửa vách: `thieu_cua_vach`, `thieu_cua_vach_so_thiet_ke`.
  - Gió qua giàn: `mo_them_gio_qua_gian`, `nua_quat_them_gio_qua_gian`, `nua_quat_dau_gian_lanh`.
  - Ẩm: `am_cao_do_thoi_tiet`, `am_cao_do_lam_mat`.
  - Dao động: `dao_dong_khi_vao`, `dao_dong_gian_ga_con_lap_phun_suong`.
  - Luật giàn: `gian_hen_gio_am_cao` (giàn bật / tắt trong dải ẩm 85–90%), `gian_am_ngoai_75` (có giàn khi ẩm ngoài > 75% — chỉ cảnh báo).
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
- Mỗi lần đổi đều chạy lại bảng vàng v4.5 (`test/fixtures/golden_v4_5.json`; v4.4 giữ để đối chiếu) và ca vàng chuỗi giờ (`test/fixtures/golden_cam_bien_v2.json`; v1 giữ để đối chiếu).
- SmartPoultry chỉ nhận bản có mã kiểm sha256 kèm bảng vàng xanh. Công cụ kiểm độc lập: `tools/kiem-loi-chung.js` (in VERSION + sha256, chạy bảng vàng v4.5 và ca vàng chuỗi giờ; thoát mã 0 khi đạt):
  `node kiem-loi-chung.js <lõi.js> <golden_v4_5.json> <golden_cam_bien_v2.json> <thoi-tiet-dong.json> <thoi-tiet-he.json>`

## 6b. Hai hàm thêm ngày 25/12 (14.99)
- `amTuKhoUot(T, Tw, P = 1013,25 hPa)` → ẩm % từ nhiệt kế khô T và ướt Tw (°C), công thức máy khô–ướt có gió qua bầu ướt, A = 6,53·10⁻⁴ /K (WMO-No.8; ISO 7726 gió ≥ 3–5 m/s). Trả `null` khi Tw > T + 0,05°C (sai số đọc) hoặc số vào sai; Tw lớn hơn T trong 0,05°C coi như Tw = T.
- `gioiHan(h, d, To, RHo)` → phân rã giới hạn khi nóng:
  - `twb`: nhiệt kế ướt ngoài;
  - `gio_co_ich` = min(UGA, gió bão hòa);
  - `kh`: khí hậu, cảm nhận tốt nhất ở đầu giàn với thiết bị tốt (giàn hiệu suất tốt nhất UGA khi ngoài ≥ 28°C, không hạ quá điểm ẩm 85%, gió có ích tối đa — quy ước "thiết bị tốt");
  - `chuong`: chuồng theo hồ sơ, lấy cách tốt hơn giữa (tunnel đủ quạt 50 Hz + giàn liên tục nếu đúng luật, gà ≥ 25 ngày) và cách khuyến cáo của `recommend` (giàn hẹn giờ, luật giàn theo tuổi), đánh giá ở đầu quạt; `theo_khuyen_cao: true` khi lấy cách khuyến cáo. Mỗi phần có `{ t, rh, gio, gian, cn, mt, lech }`;
  - `vung_tren`.
- Ca vàng chuỗi giờ: mã kiểm (sha) không còn gồm số phiên bản lõi, nên thêm hàm không làm đổi ca vàng. Số trong ca giữ nguyên, đã đối chiếu ngày 25/12.

## 6c. Luật giàn sửa và hàm thêm ngày 25/12 (14.102)
- **Luật 7 sửa** (anh Dương duyệt 25/12): ẩm chuồng ≤ 85% như cũ. 85–90% (ngoài ≥ 28°C): giàn **chỉ hẹn giờ** (không liên tục), khi đầu quạt mát hơn cách tốt nhất giữ ≤ 85% ít nhất 1°C (quy ước). Trên 90% không giàn. Không áp cho phun sương gà con.
- `recommend`: `gian` thêm trường tùy chọn `am_85_90: true` (giàn hẹn giờ trong dải 85–90%) và `bat_khi_kho: true` (nghỉ > 30 phút: bật 1 phút khi mặt giàn đã khô). Mã ghi chú mới `gian_hen_gio_am_cao`.
- `gianTheoPhi(h, d, To, RHo, Q, phi)` → khí tunnel với giàn chạy trung bình φ (cùng công thức `recommend`): `{ v, Tp, Ti, Ri, Tf, Rf, gin, gap, gfan, phi_min, lich }`; `lich` = `null` (φ = 0), `gian_lien_tuc` hoặc `gian_hen_gio` (như `recommend`).
- `phiTuNghi(h, Q, To, RHo, nghi_phut)` → φ trung bình của giàn hẹn giờ bật 1 phút / nghỉ `nghi_phut` (cùng mô hình khô giàn).
- `simulate(h, d, To, RHo, st)`: `st.gian_phi` tùy chọn (0…1) cho giàn hẹn giờ; không có → giàn liên tục như cũ.
- `gioiHan`: phần khí hậu dùng trần 90% khi mát hơn ≥ 1°C (với giàn lý tưởng điều này hầu như không xảy ra — vẫn dừng ở 85%).

## 6d. Theo nguồn và tách giới hạn ngày 25/12 (14.108–14.109)
Anh Dương duyệt 25/12 sau khi chạy số thật ở mục 14.108.
- **D4** `cobbWind` theo Cobb 2021 (cận trên bảng gió tối đa): ≤ 5 ngày 0,3 · ≤ 14 ngày 0,5 · ≤ 28 ngày 1,8 · từ 29 ngày 3,0 m/s. Hàng 22–28 ngày giữ 1,8 là quy ước (Cobb 2021 không có hàng này; gió không giảm khi gà lớn).
- **D12** `ugaWind` từ 29 ngày = 3,0 m/s (trước 3,4), khớp hồ sơ 14.40.
- **D5** hẹn giờ thông gió tối thiểu bật **45 s** (trước 40 s), theo Cobb 2021 (ngày 1: 45–60 s) và Fancom (bật tối thiểu 45 s).
- **D6** `h.Pthrow` = nội suy bảng Cobb 2021 mục 9.3 theo bề rộng (`COBB_AP`: 10/12/15/18/21/24 m → 20/25/31/37/43/49 Pa); hẹp hơn 10 m giữ 20 Pa; trần 37 Pa giữ nguyên. Chuồng 14 m: 32,6 → 29 Pa, tần số tối thiểu cửa vách 41 → 39 Hz.
- **D1** `gian` kiểu `gian_hen_gio` (ở `recommend` và `gianTheoPhi().lich`) thêm trường tùy chọn cho bộ điều khiển bơm (Cobb 2021: không chạy bơm theo đồng hồ chu kỳ):
  - `bat_khi_c`: bật bơm khi khí đầu quạt ≥ số này (nhiệt trung bình mô hình + nửa dao động, cách ngưỡng tắt ≥ 1°C, dưới nhiệt lúc giàn khô);
  - `tat_khi_c`: tắt khi khí đầu quạt ≤ số này = nhiệt lúc giàn ướt hẳn + 0,5°C làm tròn lên (quy ước = sai số nhiệt kế, để ngưỡng luôn tới được);
  - `tat_khi_am`: hoặc tắt khi ẩm chuồng ≥ 85% (90% khi `am_85_90`);
  - `tat_dau_gian_c` (chỉ khi giàn ướt hẳn làm đầu giàn lạnh quá MT − 2): hoặc tắt khi khí đầu giàn ≤ số này (luật 6).
  `phi`, `nghi_phut`, `dao_dong_c` giữ nguyên ý nghĩa (mô hình, để hình dung). Hàm mới `nguongBom({ Tf, sw, TfUot, TfKho, amMax, TpUot, TpMin })`, `tpToiThieu(d, To, RHo, v)`, `phiTheoNhiet(h, d, To, RHo, Q)` (φ trung bình khi trại bơm theo nhiệt với ngưỡng đặt đúng: làm mát vừa đủ về vùng trên, chặn bởi ẩm 85% và đầu giàn; quy ước — dùng khi chưa biết φ thật). Lượt kiểm dời các ngưỡng nhiệt theo lệch nhiệt đo − mô hình (kẹp ±3°C).
- **D3** mã ghi chú mới `gian_am_ngoai_75`: có giàn (không phải phun sương) khi ẩm ngoài > 75%. Chỉ cảnh báo, không đổi lựa chọn.
- **Tách giới hạn** hàm mới `phanLoaiGioiHan(vuot, kh, ch)` → `'khi_hau' | 'chuong' | null`. `vuot` = cảm nhận − mục tiêu − vùng trên ở chỗ tính mức; `kh`, `ch` = phần khí hậu / phần chuồng thêm vào (từ `gioiHan`, `ch` = `null` khi thiếu thông số). Trả `null` khi không vượt hoặc khi `kh + ch` thiếu hơn phần vượt quá 1,5°C. Chỉ dùng khi thiết bị đang chạy tối đa (hoặc đúng cách mô hình đã chạm trần). Lượt kiểm dùng hàm này để không báo 🔴 vận hành; mức gà vẫn giữ nguyên trong `muc`.
- Hằng mới xuất ra: `COBB_AP`, `ON_MIN` (45).

## 6e. Hệ số ẩm chuồng ngày 2/1/2027 (14.120–14.121)
Anh Dương duyệt 2/1. Chuồng thật ẩm hơn mô hình (nền ướt, núm uống rò, mật độ): ca đo 37 ngày ra ×1,5 (14.118). Đổi nhỏ: trường tùy chọn, hai hàm mới; để trống thì mọi kết quả như bản 2026-12-25.3.
- `house(p)`: `p.am_chuong = { k, tuoi }` tùy chọn — `k` hệ số đã lưu (kẹp 1–2; bên gọi lưu 1 + 0,8 × (hệ số đo − 1) vì đoán dư làm gà lạnh), `tuoi` ngày tuổi lúc đo. Thiếu / sai → `h.amChuong = null` = ×1.
- `heSoAm(h, d)` → hệ số dùng ở tuổi d: cửa sổ [tuoi − 7, tuoi + 10]; mép dưới 1/3, 2/3; mép trên giảm dần 5 ngày (tuoi + 6 … tuoi + 10: 5/6 … 1/6); đo lúc ≥ 14 ngày thì gà < 14 ngày = 1. Nhân vào hơi nước gà thải ở `recommend`, `simulate`, `gianTheoPhi`, `rhAtMeasuredT` (ẩm dự báo, gió thải ẩm, mục tiêu F10, chặn giàn 85%).
- `recommend` thêm trường `he_so_am` (hệ số đã dùng).
- Chỉ khi hệ số > 1 (×1 giữ nguyên số): nhánh thông gió tối thiểu, trời lạnh (ngoài < Ts = mục tiêu ở ẩm mục tiêu − 0,5), ngoài khô hơn trạng thái đích, ẩm ở Ts vượt ẩm mục tiêu, khí < Ts → sưởi giữ Ts (không để F10 tra ở ẩm chuồng ướt coi là đạt — hai nghiệm F10, chọn nghiệm sưởi). Mã ghi chú mới `suoi_giu_muc_tieu_am_cao`. Ẩm cao khi ngoài khô và hệ số > 1 ghi mã mới `am_cao_do_chuong` thay cho `am_cao_do_thoi_tiet`.
- `heSoAmDo(h, d, To, RHo, Q, Tm, RHm)` → `{ k_do, k_luu, dA, sai }` từ một lần đo: (ẩm tuyệt đối trong − ngoài) × lưu lượng thực / hơi nước gà mô hình; `sai` = ± hệ số do máy đo ±1°C / ±3% ẩm (Kestrel 3000); `null` khi số vào sai.
- Lõi không đọc ngày: bỏ hệ số khi hết hạn theo ngày (Ga-app: 12 ngày) và điều kiện được lưu (ẩm trong + ngoài đo cùng máy, sưởi tắt, cửa vách, chênh ẩm tuyệt đối ≥ 3 g/m³, khớp mô hình ±1,5°C) là việc của bên gọi. SmartPoultry có nhật ký đo nhiều lần: có thể tính từ nhiều lượt đủ điều kiện (đề xuất lấy trung vị, quy ước).
- Bảng vàng v4.5 và ca vàng chuỗi giờ không đổi (không dùng `am_chuong`).

## 7. Nhật ký đổi
- **2027-01-02.1** (đổi nhỏ: trường tùy chọn, hàm mới): hệ số ẩm chuồng `p.am_chuong`, `heSoAm`, `heSoAmDo`, trường `recommend.he_so_am` (mục 6e). Bảng vàng v4.5 và ca vàng chuỗi giờ giữ nguyên số.
- **2026-12-25.3** (đổi số theo nguồn, có trường / mã / hàm mới): D4, D5, D6, D12, D1, D3 và `phanLoaiGioiHan` (mục 6d). Bảng vàng **v4.5**: đổi 5/24 ca, đều ở thông gió tối thiểu / chuyển tiếp khi lạnh. #4 (1 ngày 16°C/93%) lưu lượng yêu cầu 1.870 → 1.719 m³/h (bật 45 s đã cấp đủ gió thải ẩm), gió thực 1.871 → 1.965, sưởi 13,0 → 13,7 kW; #7 bật 187 → 195 s ở 39 Hz; #16, #24 lưu lượng +0,1–0,7%; #21 (sưởi kẹt 12 kW) lệch −6,5 → −7,0°C. Không ca nóng nào đổi. Ca vàng chuỗi giờ **v2**: đổi mã kiểm cả 6 ca, mức từng giờ không đổi; đông 3 ngày sưởi 337 → 402 kWh/ngày (+19%, do bật 45 s và quạt ra nhiều gió hơn ở 29 Pa).
- **2026-12-25.2** (đổi luật, có trường / mã mới): luật 7 sửa (giàn hẹn giờ khi ẩm 85–90%), thêm `gianTheoPhi`, `phiTuNghi`, trường tùy chọn `st.gian_phi` của `simulate`. Bảng vàng **v4.4**: đổi 4/24 ca — các ca nóng ẩm 32°C/80% (#6 10 ngày, #10 20 ngày, #14 30 ngày, #18 42 ngày) từ "tunnel không giàn" sang "tunnel + giàn hẹn giờ", lệch giảm 1,6–2,0°C (#6 từ 🔴 xuống 👁). 20 ca còn lại và ca vàng chuỗi giờ giữ nguyên số. Lứa hè mô phỏng: 118 giờ đổi, không giờ nào nóng hơn.
- **2026-12-25.1** (đổi nhỏ): thêm `amTuKhoUot`, `gioiHan`. Các hàm cũ không đổi; bảng vàng v4.3 và ca vàng chuỗi giờ giữ nguyên số. Công cụ `tools/kiem-loi-chung.js` sửa cách tính mã kiểm ca chuỗi giờ (bỏ `phien_ban`): cần chép lại bản mới kèm `golden_cam_bien_v1.json` mới.
- **2026-12-24.2** (đổi nhỏ): thêm `danhGiaCamBien`, `tongHopNgay` (đã qua soát độc lập 3 vòng: mất số giữa khung, bản ghi tách trường, cận nóng / lạnh khi thiếu trạng thái hoặc ẩm, mốc 🔴 riêng, chu kỳ theo từng chuỗi, giữ ẩm / trạng thái qua ranh cửa sổ, đứng yên theo bộ trường, tunnel thiếu lưu lượng quạt tính theo cận). `recommend` không đổi, bảng vàng v4.3 giữ nguyên.
- Chưa làm (b2, chờ thông số YF500): đánh giá chi tiết theo chu kỳ hẹn giờ (T1/T2) và trạng thái quạt đọc từ cảm biến; trung bình nhiệt và đỉnh CO₂ theo từng chu kỳ.
