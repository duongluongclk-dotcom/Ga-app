# Bảng chuẩn luật và tham số — App Tiểu khí hậu (v1.8, 02/01/2027)

Một nguồn duy nhất cho mọi luật và con số mà lõi (`climate-core.js`, bản 2027-01-02.1) và lượt kiểm (`src/luot-kiem.js`, app 2027-01-02.2) đang dùng, có đối chiếu với nguồn gốc. v1 (25/12) là bảng hiện trạng; v1.1 (25/12 tối) ghi các quyết định D1–D12 anh duyệt sau khi chạy số thật (hồ sơ 14.108, làm ở 14.109).

## Cách đọc

| Cột | Ý nghĩa |
|---|---|
| **Mã** | P = tham số (con số / bảng), R = luật (điều kiện / thứ tự). Mã cố định, không dùng lại. |
| **Loại** | **CN** = lấy thẳng từ chuẩn ngành; **SN** = suy ra từ nguồn bằng công thức / nội suy; **QU** = quy ước của dự án, chưa có nguồn. |
| **Đối chiếu 25/12** | ✅ khớp nguồn gốc · ⚠️ lệch nguồn (xem mục D) · ❓ chưa mở được bản gốc trong lần rà này |
| **Duyệt** | mục hồ sơ kỹ thuật nơi anh chốt; "hồi tố" = em tự thêm, anh duyệt lại ngày 25/12 |

**Thứ bậc nguồn khi mâu thuẫn** (đã chốt): Cobb / Aviagen → UGA + hãng thiết bị → Feed Academy / De Heus → quy ước.

**Nguồn đã mở lại ngày 25/12:**
- Cobb Broiler Management Guide 2021 (bản tiếng Anh).
- Ross Broiler Handbook 2025 (Bảng 6.1, 6.2; trang 72–85).
- Ross 308 Performance Objectives 2022.
- Datasheet quạt V4D13A0M11036 (Multifan / Big Dutchman 130 cm).
- CIGR 2002 (công thức nhiệt gà).
- MSU P2774.
- Cobb Breeder Guide (trích đoạn trên thepoultrysite).

Feed Academy, De Heus Combi và bảng khả năng làm mát (anh gửi 16/11) là tài liệu nội bộ, đối chiếu qua hồ sơ.

---

## A. Mục tiêu và nhiệt cảm nhận

| Mã | Nội dung (giá trị đang dùng) | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-A1 | Nhiệt mục tiêu theo tuổi × ẩm chuồng 30–70%. Các hàng 0 / 7 / 14 / 28 ngày: 34-33-32-31-30 · 32-31-30-29-28 · 29-28-27-26-25 · 25-24-23-22-21 °C | `COBB21`, `cobbT` | Cobb 2021, bảng "Temperature Recommendation Based on House RH" (tr. 40) | CN | ✅ 4 hàng khớp. Nhãn hàng cuối in mờ ("28") | 14.53 |
| P-A2 | Từ 28 ngày giữ hàng cuối; giữa 14 → 28 ngày nội suy thẳng | `cobbT` | — | QU | — | 14.53 |
| P-A3 | Ẩm > 70%: mục tiêu giảm 1,2°C mỗi 10% (F10) | `target` | Feed Academy Excel F10 | SN | ❓ (đối chiếu qua 14.45) | 14.46 |
| P-A4 | Vùng tối ưu: mục tiêu −1…+1°C. Gà < 10 ngày: vùng trên +2,8°C | `upperBand` | +2,8 = 5°F của UGA | SN | ✅ mốc 5°F | 14.56 |
| P-A5 | Hệ số gió c theo tuổi: 8 → 3 °C/(m/s), từ 35 ngày = 3 | `CHILL` | Feed Academy (cột Chill-effect) | CN* | ❓ (tài liệu nội bộ) | 14.10 |
| P-A6 | Hiệu ứng gió: ≤ 1 m/s thì = c·v; > 1 m/s thì = c·v^0,681; trần 6°C | `windCurve` | Mũ 0,681 neo điểm Aviagen (2,5 m/s → 5,6°C); trần theo UGA + Aviagen | SN | ✅ tính lại: 29,4°C, 2,5 m/s → 23,8°C (Ross 2025 tr. 81 ghi ≈ 23,8) | 14.10 |
| P-A7 | Hệ số r(T): = 1 tới 29,4°C, giảm dần, = 0 ở 37,8°C; nối thẳng | `rT` | UGA (giảm ½ từ 24 → 31°C), UKY / Auburn (37,8°C) | SN + QU | ❓ | 14.44 |
| P-A8 | Gió tầm gà = k × gió mặt cắt, k mặc định 1 | `feel(...,k)` | Penn State 2/3, UKY ½ — chưa đủ để chọn | QU | — | 14.11 |

## B. Gà

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-B1 | Cân và cám theo ngày 0–56, trộn trống mái (as-hatched) | `ROSS_PO` | Ross 308 PO 2022 | CN | ✅ ngày 55 = 4.230 g, ngày 56 = 4.318 g khớp bản 2022 | 14.53 |
| P-B2 | Tổng nhiệt gà tỏa 10,62·m^0,75 W/con | `qsBird`, khí CO₂ | CIGR 2002 (gà thịt) | CN | ✅ | 14.53 |
| P-B3 | Phần nhiệt hiện: 0,72 / 0,63 / 0,47 ở 15,6 / 21,1 / 26,7°C | `fsCIGR` | CIGR (phần nhiệt ẩn 0,28 / 0,37 / 0,53) | CN | ✅ khớp công thức 0,8 − 1,85·10⁻⁷(t + 10)⁴ | 14.53 |
| P-B4 | Nhiệt hiện tính ở **nhiệt mục tiêu 60%**, không ở nhiệt chuồng thực | `Qb` | — | QU | — (cần ghi rõ) | — |
| P-B5 | CO₂ gà thải 0,185 m³/h cho mỗi kW tổng nhiệt | sàn CO₂, CO₂ dự báo | CIGR (185 L/h/hpu) | CN | ✅ (WUR: gà thịt thực tế thấp hơn → con số này an toàn) | 14.85 A2 |
| P-B6 | Hơi nước thải H = (1,8F − 0,3F + 1 + 0,12F)/24 | thải ẩm | Feed Academy | CN* | ❓ (tài liệu nội bộ) | 14.33 |
| P-B7 | Ẩm mục tiêu cho thải ẩm: 60 → 75%, từ 21 ngày = 75% | `RH_MOIST` | Feed Academy | CN* | ⚠️ lệch Cobb và Ross, xem D9 | 14.33 |

## C. Thông gió sàn và chất lượng khí

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-C1 | Sàn Ross, m³/h/con theo cân (0,05 kg → 0,09 … 5,00 kg → 2,89) | `ROSS_MV` | Ross Handbook 2025, Bảng 6.2 (tr. 77) | CN | ✅ 6 hàng mẫu khớp | 14.53 |
| P-C2 | Sàn CO₂ = lưu lượng giữ CO₂ ≤ 3.000 ppm, ngoài trời 420 ppm | `co2kg` | Cobb ≤ 3.000; Ross "< 3.000" | CN | ✅ | 14.85 A2 |
| R-C3 | Sàn chất lượng khí = max(CO₂, Ross 6.2), không bao giờ xuống dưới | `recommend`, `hardCheck('san')` | luật 3 | CN | ✅ | 14.39 |
| R-C4 | Trần thông gió thải ẩm = 2 × sàn (lõi `recommend`, theo thời tiết — giữ nguyên). **Lượt kiểm (theo số đo) và NH₃ ≥ 20: trần = max(2 × sàn, 2 m³/h/kg)** (14.119, anh duyệt 1/1/2027) | `recommend`; lượt kiểm `tranAm` | Aviagen poster thông gió tối thiểu: ẩm > 60% → tăng thông gió, không ghi trần; 2 m³/h/kg: tài liệu Tất Thắng (De Heus) | QU | — | 14.39, 14.118, 14.119 |
| P-C5 | Thang CO₂: 👁 2.500 · 🟠 3.000 · 🔴 3.500 ppm | mức, cảm biến | Cobb 3.000; Ross > 3.500 gây báng nước | CN | ✅ | 14.53 |
| P-C6 | Thang NH₃: 🟠 10 · 🔴 20 ppm | mức, cảm biến | Cobb < 10; Ross > 20 tăng bệnh hô hấp, > 25 giảm tăng trọng | CN | ✅ | 14.53 |
| P-C7 | CO < 10 ppm | ghi chú | Cobb, Ross < 10 | CN | ✅ | 14.53 |
| P-C8 | Lượt kiểm, khí độc (B1): CO₂ ≥ 3.000 hoặc NH₃ ≥ 20 là sàn cứng; đưa CO₂ về 2.800 bằng cân bằng khối lượng | `khiPlan` | 2.800 = chừa 200 ppm | QU | — | 14.102 (hồi tố một phần) |
| P-C9 | Nấc NH₃ = +30% gió, tới trần 2 × sàn | `khiPlan` | — | QU | — | 14.102 |

## D. Quạt, cửa vách, áp

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-D1 | Đường quạt Q = 46.700 − 149·P − 1,7·P² (m³/h, P Pa) | `fShape` | Datasheet V4D13A0M11036: 46.700 / 40.700 / 35.000 ở 0 / 30 / 50 Pa | SN | ✅ sai ≤ 1,2% ở 0–70 Pa | 11.12 |
| P-D2 | Áp ném gió = nội suy bảng Cobb theo bề rộng (10/12/15/18/21/24 m → 20/25/31/37/43/49 Pa); hẹp hơn 10 m giữ 20 Pa; trần 37 Pa | `COBB_AP`, `Pthrow` | Cobb 2021 mục 9.3; trần 37 Pa theo luật 11 (Aviagen 30–40) | CN | ✅ đã sửa theo D6 (14 m: 32,6 → 29 Pa) | 14.10, 14.109 |
| P-D3 | Tần số tối thiểu cửa vách = 50·√(P/50) Hz | `fmin` | luật quạt (áp ∝ n²) | SN | — | luật 9 |
| P-D4 | Dưới 50 Hz nhân hệ số 0,94 | `fanVach`, `tunQ` | Catalog 80% Hz: 27.000 m³/h ở 30 Pa | SN | ❓ | 11.13 |
| P-D5 | Áp tunnel ∝ Q², neo 35 Pa khi đủ quạt | `tunQ` | — | QU | — | 14.85 A4 |
| P-D6 | Hằng số cửa 13.717 m³/h/m² ở 24,9 Pa | `inlets` | UGA (750 cfm/ft² ở 0,10 in) | CN | ✅ quy đổi đúng | 14.10 |
| P-D7 | Lưu lượng một cửa vách = 3.000 m³/h (chọn 1.350 / 1.450 / 2.500 / 3.000) | `INLET_TYPES` | De Heus Combi "in practice" | CN* | ❓ (nội bộ) | 20/12 |
| P-D8 | Khe cửa tối thiểu 4 cm | `inlets` | Cobb 2,5–5 cm; Ross 3–5 cm | SN | ✅ nằm trong dải | 20/12 |
| P-D9 | Chuyển tiếp tối đa = ½ số quạt, giới hạn bởi sức chứa cửa | `trans` | Cobb ~50%; Ross 40–50% công suất tunnel | CN | ✅ | 14.75 |
| P-D10 | Độ kín: lộ 6 / 10 / 15 ×10⁻⁴ × diện tích sàn; U = 0,5 | `house` | — | QU | — | — |

## E. Gió và tunnel

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-E1 | Gió "thường" theo tuổi: ≤ 5 ngày 0,3 · ≤ 14 ngày 0,5 · ≤ 28 ngày 1,8 · từ 29 ngày 3,0 m/s | `cobbWind` | Cobb 2021 (cận trên bảng gió tối đa tới 21 ngày); 22–28 ngày giữ 1,8 là QU; từ 29 ngày Cobb bản cũ | CN + QU | ✅ đã sửa theo D4 | 14.55, 14.109 |
| P-E2 | Trần UGA: ≤ 14 ngày 1,5 · ≤ 28 ngày 2,5 · từ 29 ngày 3,0 m/s | `ugaWind` | UGA theo 14.40 | CN? | ❓ chưa tìm thấy trang UGA gốc; ≥ 29 ngày đã sửa 3,4 → 3,0 cho khớp hồ sơ (D12) | 14.40, 14.109 |
| P-E3 | Gió bão hòa = mức gió mà hiệu ứng chạm 6°C | `vsat` | suy từ P-A6 | SN | ✅ | 14.42 |
| R-E4 | Trần gió có ích: < 29 ngày = min(UGA, bão hòa); ≥ 29 ngày = gió tối đa chuồng. Số quạt làm tròn như lõi | `recommend`, `tranGio` | luật 5 | SN + QU | ✅ (lõi và lượt kiểm dùng chung từ 25/12) | 14.44, 14.104 |
| R-E5 | Chỉ vượt gió thường khi cảm nhận vượt vùng trên | `recommend` | — | QU | — | 14.44 |
| R-E6 | Đầu giàn cảm nhận ≥ mục tiêu − 2°C; đầu quạt ≤ vùng trên (luật 6) | `search`, `dauGian` | — | QU | Không thêm cảnh báo chênh dọc chuồng ≤ 2,8°C của Cobb: chạy số thật thấy hè gần như không xảy ra, đông báo giả 87% giờ tunnel nhẹ (D8) | 14.5x, 14.108 |
| R-E7 | Nóng → tunnel trước; chuyển tiếp chỉ khi tunnel làm đầu giàn < mục tiêu − 2 | `recommend` | — | QU | ⚠️ Cobb: lên tunnel khi vượt mục tiêu 2–3,5°C; Ross: ở chuyển tiếp càng lâu càng tốt (D8) | 14.59 |
| R-E8 | Luật 6 hai đầu: chọn cách có phần vượt lớn nhất nhỏ nhất | lượt kiểm | — | QU | — | 14.96 |
| R-E9 | Không ghép được số đo: so với phần nóng ước tính sau khi về cửa vách (gió cửa vách tại gà = 0) | lượt kiểm | — | QU | — | 14.104 |

## F. Giàn mát và phun sương

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| R-F1 | Chỉ chạy giàn khi ngoài ≥ 28°C | `padok` | Cobb: không chạy dưới 28–29°C | CN | ✅ | luật 7 |
| R-F2 | Ẩm chuồng ≤ 85% | `search`, `hardCheck` | Cobb 2021 tr. 80: "không quá 85%" | CN | ✅ | 14.45 |
| R-F3 | 85–90%: bơm giàn chỉ bật / tắt (không liên tục) khi mát hơn ≥ 1°C; > 90% không chạy | lõi, `gianDo` | Cobb Breeder "85–90%"; MSU 85–90 | QU | Giữ, ghi rõ trái Cobb gà thịt 2021 (85%). Theo đúng Cobb thì hè miền Bắc mất ~⅓ số giờ giàn, gà 10–24 ngày vượt > 2°C tăng 15% → 21% số giờ (D2, 14.108) | 14.102, 14.108 |
| R-F4 | Gà < 25 ngày chỉ khi khí > mục tiêu + 2,8°C | `padok`, `gian_ga_nho` | Cobb "không dùng trước 25 ngày"; UGA gà con nóng 5–10°F | SN + QU | Giữ ngoại lệ theo UGA. Bỏ ngoại lệ thì gà 10–24 ngày vượt > 2°C tăng 15% → 35% số giờ; trại thật cũng bật giàn tuần 1–3 (D7, 14.108) | 14.56, 14.108 |
| R-F5 | Bật đủ quạt tunnel trước khi bật giàn; không tắt quạt khi giàn chạy | ghi chú | Cobb, UGA, UT D162 | CN | ✅ | — |
| R-F6 | Giàn φ < 1: bộ điều khiển bơm — **bật khi khí đầu quạt ≥ A°C; tắt khi ≤ B°C, hoặc ẩm chuồng ≥ 85% (90% trong dải 85–90%), hoặc khí đầu giàn ≤ C°C** (chỉ khi giàn ướt hẳn làm đầu giàn lạnh quá MT−2). B = nhiệt đầu quạt giàn ướt hẳn + 0,5°C (QU, sai số nhiệt kế); A = trung bình mô hình + nửa dao động, cách B ≥ 1°C, dưới nhiệt giàn khô. Lượt kiểm dời A, B theo lệch nhiệt đo đầu quạt, C theo lệch đo đầu giàn (không neo khi trại đang bơm theo nhiệt). Bước 3 có lựa chọn "bơm bật / tắt theo nhiệt"; φ khi đó ước tính bằng `phiTheoNhiet` (QU: bộ điều khiển đặt đúng). Số phút chỉ để hình dung | `nguongBom`, `tpToiThieu`, `gian.bat_khi_c / tat_khi_c / tat_khi_am / tat_dau_gian_c` | Cobb 2021: không chạy bơm theo đồng hồ chu kỳ; ẩm chuồng ≤ 85% | CN + QU | ✅ đã sửa theo D1 (trước: hẹn giờ 1 phút / nghỉ X phút); sửa sau soát 14.109 v1 | 14.102, 14.109 |
| P-F7 | Hiệu suất giàn 15 cm theo vận tốc qua giàn (0,79 ở 0 m/s; 0,74 ở 1,78 m/s) | `eta15` | UGA / hãng giàn | CN | ✅ Cobb: 75% ở 1,78 m/s | 14.2x |
| P-F8 | Bảng khả năng làm mát (T − T ướt theo T, ẩm) | `POT_TAB` | Bảng anh gửi 16/11 | CN* | ✅ khớp tâm trắc ≤ 5% | 16/11 |
| P-F9 | Mô hình khô giàn: tp = 10k, td = 30k phút, k kẹp 0,5–4 | `drying` | — | QU | — (cần đo tại trại) | 14.5x |
| R-F10 | Gà < 10 ngày: phun sương ngoài trước giàn, bơm tắt; φ = 0,6 | `FOG` | UGA B1264, UKY ch. 9 | SN + QU | ❓ | 14.57 |
| R-F11 | Ngoài ẩm > 75% mà có giàn: **chỉ cảnh báo** (mã `gian_am_ngoai_75`), không chặn | `recommend` | Cobb 2021 tr. 80 (lỗi thường gặp) | CN (dạng cảnh báo) | Đã thêm theo D3. Chặn cứng làm gà nóng thêm 0,2–0,3°C trung bình vì ~½ số giờ nóng ở miền Bắc có ẩm ngoài > 75% (14.108) | 14.109 |
| R-F12 | Ẩm ước tính (chưa đo) > 80%: không khuyên bật giàn | lượt kiểm | — | QU | — | 14.99 |

## G. Sưởi

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| R-G1 | Sưởi vừa đủ giữ lệch −0,5°C | `solveHeat` | — | QU | — | 14.82 |
| R-G2 | Lạnh + ẩm cao: tăng gió tới 2 × sàn, sưởi giữ mục tiêu; chưa có kW thì giữ sàn (lõi, theo thời tiết). Lượt kiểm: xem R-N12 | `recommend` | MSU P2744 / Auburn: ẩm chuồng 50–70%; UGA: thải ẩm cần quạt + sưởi + cửa gió | QU | — | 14.39, 14.119 |
| R-G3 | Khi làm mát không sưởi; gà lạnh không tắt sưởi đang chạy | `hardCheck`, lượt kiểm | — | QU | — | 14.104 B4 |
| P-G4 | Sưởi khi tăng gió đẩy khí: tính neo số đo (0,335·ΔQ·ΔT) | `suoiKhi` | — | QU | — | hồi tố |

## H. Thông gió tối thiểu hẹn giờ (luật 8)

| Mã | Nội dung | Nơi dùng | Nguồn | Loại | Đối chiếu | Duyệt |
|---|---|---|---|---|---|---|
| P-H1 | Bật tối thiểu 45 s | `ON_MIN` | Cobb 2021 (ngày 1: 45–60 s); Fancom (tối thiểu 45 s) | CN | ✅ đã sửa theo D5 (trước 40 s). Sưởi gà úm mùa đông tăng ~7–19% (14.108–14.109) | 14.84, 14.109 |
| P-H2 | Chu kỳ 5–10 phút theo nhu cầu | `CY_MIN`, `CY_MAX` | UKY (5 phút tốt hơn); Cobb: ưu tiên 5 phút, không quá 10 | CN | ✅ nằm trong dải Cobb | 14.84 |
| R-H3 | Nhu cầu < 1 quạt thì hẹn giờ; nghỉ < 45 s (= bật tối thiểu) thì chạy liên tục; trạng thái đang bật < 45 s không được giữ | `henGio`, `hardCheck` | — | QU | — | 14.84, 14.109 |

## I. Thang mức (quy ước, soát bằng số liệu đàn)

| Mã | Nội dung | Nguồn | Loại | Duyệt |
|---|---|---|---|---|
| P-I1 | Phía nóng (so vùng trên): ≤ 1°C 👁 · 1–3°C 🟠 · > 3°C 🔴 | — | QU | 14.61 |
| P-I2 | Phía lạnh: dưới −1…−3 là 👁 (gà con 🟠); dưới −3 là 🟠 (gà con 🔴) | — | QU | 14.61 |
| R-I3 | Chạm trần nâng 🟠 → 🔴 | — | QU | 14.61 |
| R-I5 | Thiết bị đang chạy tối đa (hoặc đúng cách mô hình đã chạm trần), không còn bước đổi, gà nóng ≥ 🟠 khớp số, không khí độc, không phải ca kiểm 6 điểm → không báo 🔴 vận hành, nhãn "🌡 Giới hạn thời tiết" hoặc "🏠 Giới hạn chuồng / thiết bị" theo phần lớn hơn (`phanLoaiGioiHan`); phần chưa giải thích > 1,5°C thì không nhãn. Mức gà vẫn hiện | QU | 14.109 (anh duyệt 25/12) |
| P-I4 | Ẩm: vượt ẩm mục tiêu +5% 👁, +10% 🟠 | — | QU | 14.85 A3 |

## J. Ghép số đo với mô hình

| Mã | Nội dung | Nguồn | Loại | Duyệt |
|---|---|---|---|---|
| P-J1 | Khớp: nhiệt ±1°C và ẩm ±6% khi đo bằng Kestrel; ±2°C / ±10% với nguồn khác | — | QU | 14.66 |
| P-J2 | Lệch quá lớn: > 4°C hoặc > 20% | — | QU | 14.66 |
| P-J3 | Chẩn đoán giàn kém: hiệu suất < 0,65 khi T − T ướt ≥ 6°C | Ross: giàn 70–85% | SN | 14.66 |
| P-J4 | Ẩm ước tính sai số ±10%, kẹp 20–95% | — | QU | 14.99 |
| P-J5 | Neo ẩm giàn theo số đo bằng phép cộng; lịch giàn chỉ dùng lại khi lưu lượng lệch ≤ ±2%; lưới φ bước 0,05 | — | QU | hồi tố |

## K. Lượt kiểm — chính sách bước đi (quy ước, chờ gom hàm ở bước 4)

| Mã | Nội dung | Duyệt |
|---|---|---|
| R-K0 | Giới hạn ngoài vận hành: xem R-I5 | 14.109 |
| R-K1 | Số đo khớp → theo mô hình; lệch → chỉnh 1 nấc theo hướng số đo | 14.66 |
| R-K2 | G3: 🔴 nóng mà mô hình cần nhiều gió hơn → nhảy tới số quạt nhỏ nhất về vùng trên | 14.96 |
| R-K3 | Nút hành vi gà quyết định hướng, số tính quyết định độ lớn (1 nấc) | 14.99 |
| R-K4 | Đầu giàn chưa đo luôn tính bằng lõi, kể cả khi lệch lớn | hồi tố |
| R-K5 | Đầu giàn quá lạnh: so "giữ giàn, bớt quạt" với "tắt giàn"; lệch lớn chỉ bớt 1 quạt; chênh ≤ 0,05°C coi như bằng | hồi tố |
| R-K6 | Gà có dấu hiệu nóng, gió đã ở trần → giữ giàn đang chạy | hồi tố |
| R-K7 | Chẩn đoán quạt thực yếu khi lưu lượng đang chạy ≥ 1,25 × sàn mà CO₂ ≥ 3.000 | hồi tố |
| R-K8 | Luật giàn gà < 25 ngày (khí > MT + 2,8°C) ở lượt kiểm xét trên khí **không giàn**, như lõi: giàn đang chạy thì nhiệt / ẩm đo + phần giàn làm mát theo mô hình (`khongGian`) | 14.110 (anh duyệt 25/12) |
| R-K9 | Gà lạnh khi đang chạy tunnel + giàn, ngoài ≥ 28°C: so "giảm giàn" / "bớt 1 quạt, giữ giàn" / "tắt giàn" / **giữ cách đang chạy** bằng phần lệch lớn nhất của dự báo neo số đo; không nấc nào tốt hơn hiện tại > 0,05°C thì giữ và báo giới hạn thiết bị (`namAmGian`) | 14.110 (anh duyệt 25/12) |

## M. Cửa gió vách bằng ống tròn (hồ sơ 14.113, anh duyệt 27/12, app 2026-12-27.5)

| Mã | Luật / tham số | Tên trong mã | Nguồn | Loại | Ghi chú |
|---|---|---|---|---|---|
| P-M1 | Hệ số chảy ống thẳng ngắn xuyên vách 0,75 (K ≈ 1,78) | `CD_ONG` | ASHRAE fitting 1-1 (ống gắn trong vách, t/D ≈ 0,02, L/D ≥ 0,5 → 0,72) + 2-1 (miệng xả 1,0) + ma sát ~0,06; khoảng 0,75–0,80 | QU | Chọn đầu thấp; hiệu chuẩn bằng gió đo trong miệng ống |
| P-M2 | Thành ống 3 mm (lòng = đường kính ngoài − 6 mm) | `THANH_ONG_MM` | — | QU | Ø110 → lòng 104 mm |
| P-M3 | Hệ số cửa lật trong lõi ≈ 0,59 (13.717 m³/h·m² ở 24,9 Pa) | `CD_CUA` | lõi (cửa vách) | — | Dùng để quy diện tích ống về "diện tích cửa" của lõi |
| R-M4 | Ống đối xứng hai bên: số ống khuyên luôn chẵn, ghi mỗi bên; lệch ≤ 10% (≥ 4 ống) không tô đổi | `ongMo`, `same.cua` | anh 27/12 | QU | |
| R-M5 | "Thiếu ống" chỉ khi mở hết vẫn vượt 1,1 × áp ném gió | `ongMo` | — | QU | Lõi làm tròn số cửa tương đương |
| R-M6 | Thiếu ống: dùng hết ống trước (áp ném gió), phần vượt qua giàn hé (bơm tắt) chỉ khi đầu giàn ≥ mục tiêu −2°C (như lõi) | `cuaKQ` | luật đầu giàn 14.53–14.81 | CN | |
| R-M7 | Đầu giàn sẽ lạnh nhưng quạt chạy liên tục mà đóng giàn thì áp > 37 Pa → giữ giàn hé, cảnh báo đầu giàn lạnh, khuyên lắp thêm ống (sàn khí ưu tiên trước nhiệt). Quạt hẹn giờ → đóng giàn, bù bằng thời gian bật | `cuaKQ` | thứ tự ưu tiên đã chốt; anh duyệt 27/12 | CN | |
| R-M8 | Gió trong miệng ống → áp = ½ρ(v / 0,75)² | ghi chú `khe` | P-M1 | QU | Đọc ở tâm ống cao hơn trung bình → áp ước có thể hơi cao |
| R-M9 | Ngoài < 20°C, chuồng ống ở cửa vách → nhắc đo gió tầm lưng gà cách vách 1–3 m | ghi chú | chưa có nguồn tầm ném tia ống ngang | QU | |

## N. Lượt kiểm — quyết định theo nhu cầu gà, không theo nút chế độ (hồ sơ 14.115, anh duyệt 28/12, app 2026-12-28.1)

| Mã | Luật / tham số | Tên trong mã | Nguồn | Loại | Ghi chú |
|---|---|---|---|---|---|
| R-N1 | "Sưởi khi làm mát" (R-G3) xét theo nhu cầu gà: gà không nóng, đang tunnel không giàn / phun + sưởi, và cách về cửa vách cùng lưu lượng mà không sưởi thì khí dưới mục tiêu (mô phỏng ở đúng lưu lượng đó — `canSuoi`) → bỏ tunnel, **giữ sưởi**. Gà nóng, có giàn / phun, hoặc ở lưu lượng đó không sưởi vẫn đủ ấm → tắt sưởi như cũ. Lưới an toàn: cách cuối không còn làm mát mà `canSuoi` → không tắt sưởi đang chạy (soát v1) | `repair`, `veCuaVach` | R-G3; Cobb / Aviagen: gà con trời mát chạy thông gió tối thiểu, tunnel khi nóng | QU | Trước 28/12: tắt sưởi theo nhãn Tunnel |
| R-N2 | Tunnel + sưởi: mô hình tunnel không tính sưởi → không so nhiệt đo với dự báo, chỉ so ẩm tại nhiệt đo | chẩn đoán | — | QU | Như trạng thái sưởi ở cửa vách |
| R-N3 | Cửa vách dưới Hz tối thiểu, gà không nóng → lên Hz tối thiểu nhưng lưu lượng ≤ đang chạy (hẹn giờ / bớt quạt); gà nóng giữ cách cũ (cùng số quạt × Hz tối thiểu) | `S` (compute) | P-D (Hz tối thiểu), R-H3 | QU | Lưu lượng dưới Hz tối thiểu là ước tính |
| R-N4 | Đang sưởi, cần sưởi ở lưu lượng đang khuyên (`canSuoi`; cắt từ 2 × sàn, tăng 15 % / nấc tới khi ở lưu lượng mới vẫn cần sưởi — soát v2), gà không nóng, khí chuồng không ấm hơn mục tiêu quá 1°C, khí đo dưới ngưỡng theo dõi (CO₂ < 2.500, NH₃ < 10) → gió ≤ 2 × sàn; khí chuồng ấm hơn > 1°C → giữ gió, nhắc hạ nhiệt độ đặt sưởi | ngay trước dòng cửa vách | R-C4 / R-G2 (trần thải ẩm 2 × sàn) | QU | Câu khuyên đo CO₂ / NH₃ sau chỉnh |
| R-N5 | Hỏi "gió có thật sự vào qua đầu giàn?" khi chọn Đầu giàn (tunnel), không giàn / phun, gà chưa nóng (giữa chuồng ≤ MT + vùng trên, nút gà không phải nóng) và có ít nhất một dấu hiệu: sưởi bật / biến tần < 30 Hz / gà < 10 ngày. Không = tính như cửa vách, đổi nút bước 3. Đồng ý không hỏi lại cùng trạng thái | `calc` | — | QU | Kestrel không đọc gió < 0,6 m/s nên app không tự biết |
| R-N6 | Tunnel chưa đo gió, phần trừ gió > 0,5°C → ghi "cảm nhận đã trừ …°C", nêu cảm nhận nếu gió vào qua cửa vách | ghi chú | — | QU | |
| R-N8 | Quạt chạy liên tục mà gió vượt sức chứa cửa vách ở 37 Pa (cửa lật: lõi; ống: từ số ống): đầu giàn (khí ngoài + gió phần vượt qua mặt cắt) ≥ MT − 2°C → hé giàn (bơm tắt), dòng Giàn khớp dòng Cửa vách. Đầu giàn lạnh: giàn chỉ hé khi là **ngoại lệ sàn khí** — khí đo ≥ mức theo dõi / khí độc, hoặc đóng giàn thì gió (≥ sức chứa cửa vách ở 37 Pa) dưới sàn khí (**R-M7 thu hẹp, anh duyệt 1/1/2027**). Chọn số quạt + giàn theo **phần vượt lớn nhất nhỏ nhất** (như luật 6, 14.96): nóng giữa chuồng (dự báo neo số đo, lưu lượng danh định; đang sưởi thì mô phỏng không sưởi) và đầu giàn lạnh khi hé; bằng nhau → ít quạt. Gà nóng theo số → không bớt quạt; lệch dự báo quá lớn hoặc trạng thái không khớp (R-N10) mà số quạt không đổi → không đổi quạt / giàn (giàn như đang chạy; chỉ khí độc thì hé). Giàn đang hé mà cửa vách đủ chứa ở ≤ 37 Pa, đầu giàn lạnh → đóng giàn. Vượt ở áp ném gió nhưng ≤ 37 Pa → "vừa quá sức chứa" | lượt kiểm (`sucChuaVach`, `quaGianOk`, `cuaKQ`) | luật đầu giàn 14.53–14.81; R-M6, R-M7; luật 11 (37 Pa); Auburn (lấy gió qua cửa vách, không đưa khí lạnh thẳng vào gà) | QU | 14.116, 14.117 |
| R-N9 | Đang hé giàn + sưởi, gà không nóng, vượt sức chứa cửa vách → không "giữ"; sưởi sau khi bớt quạt chỉ giữ nếu `canSuoi` | lượt kiểm | R-N1 | QU | 14.116 |
| R-N10 | Gà ≥ 14 ngày (dưới đó thường úm trong quây, cân bằng cả chuồng không đúng — quy ước), đang sưởi, hồ sơ có kW: nhiệt đo cao hơn mức máy sưởi chạy hết công suất nâng được (mô phỏng không sưởi ở lưu lượng đã khai + kW / (0,335 × Q)) quá 4°C → "trạng thái không khớp" (gió thực ít hơn khai / quạt yếu / cửa kẹt / nhiệt kế gần sưởi): báo + kiểm 6 điểm; **không đổi số quạt / giàn theo sức chứa cửa vách và không cắt gió khi sưởi** (hai khối dựa vào lưu lượng đã khai); các bước chỉnh 1 nấc theo số đo (tắt sưởi khi nóng, làm ấm khi lạnh) vẫn giữ; bước 1 nấc đổi số quạt / chế độ thì R-N8 chạy đủ theo trạng thái mới | lượt kiểm (`R.khongKhopSuoi`) | ngưỡng 4°C như "kiểm lại trạng thái" của lõi diagnose; MSU P2854 (cảm biến gần sưởi) | QU — mô hình không tính nắng: trưa nắng mùa đông có thể báo sai | 14.117, anh duyệt 1/1/2027; soát lưới: không đóng băng cả lượt; soát v1: khí đo cao vẫn giữ giàn hé, không nhắc hạ nhiệt độ đặt khi không khớp |
| R-N11 | Trời lạnh (ngoài < MT), gà rải đều, số tính nóng chỉ do ẩm > 70% (ở ẩm 70% vẫn trong vùng), không có khí độc (CO₂ ≥ 3.000 / NH₃ ≥ 20; mức theo dõi không bỏ ngoại lệ — soát v2) → không coi là nóng để chỉnh: giữ sưởi theo nhiệt (hạ nhiệt độ đặt), gió ≤ 2 × sàn (R-G2), không mở giàn / thêm quạt | lượt kiểm (`R.nongDoAm`) | R-G2 (lạnh + ẩm cao); F10 | QU | 14.117 |
| R-N12 | **R-G2 trong lượt kiểm** (14.119): ngoài lạnh hơn mục tiêu (ở ẩm mục tiêu theo tuổi), ẩm **đo** (không dùng ẩm ước tính) > ẩm mục tiêu theo tuổi + 5% hoặc NH₃ 10–19, nhiệt trong vùng (kể cả "nóng chỉ do ẩm" R-N11; gà lạnh theo số / theo gà → làm ấm trước, chỉ nhắc), không nồm (ẩm tuyệt đối ngoài < ở mục tiêu), trạng thái khớp (R-N10), số đo không lệch dự báo quá lớn, không làm mát, không khí độc → tăng gió 1 nấc (×1,3, tối thiểu +10% 1 quạt; nấc < 10% không chỉnh; không biến tần: nấc quạt nguyên không vượt trần; biến tần dưới f_min không cộng nấc), sưởi giữ mục tiêu ở ẩm sẽ đạt (target(tuổi, max(ẩm mục tiêu, ẩm dự kiến)) − 0,5, lặp 3 lần; câu R-N11 / nhắc hạ nhiệt độ đặt dùng cùng mốc), đo lại sau 15–20 phút. Trần = thấp hơn giữa mức máy sưởi giữ được mục tiêu (chưa có kW: đang sưởi thì không tăng, không sưởi thì chỉ tới mức không cần sưởi), sức chứa cửa vách (sức chứa < 1 quạt: chỉ tăng trong hẹn giờ) và max(2 × sàn, 2 m³/h/kg). Hơi nước thật neo số đo ((AH đo − AH ngoài) × lưu lượng đang chạy); nhiệt gà neo số đo khi không sưởi. Chạm trần (gió ≥ 0,9 × trần hoặc nấc quạt kế tiếp vượt) → nói rõ giới hạn: máy sưởi (kW cần) / cửa vách / bước quạt không biến tần (khuyên biến tần) / trần → kiểm nền, núm uống. R-N4 khi ẩm cao cắt về max(2 × sàn, gió đích thải ẩm), câu ghi "quá trần thải ẩm" nếu ẩm còn cao | lượt kiểm (`rg2`, `R.rg2`) | Aviagen (ẩm > 60% → tăng thông gió tối thiểu); MSU P2744, Auburn (ẩm 50–70%); UGA / UMD (quạt + sưởi + cửa gió); ngưỡng +5%, 1 nấc, 0,9 × trần: quy ước | QU | 14.118, 14.119, anh duyệt 1/1/2027; soát 3 vòng |
| R-N13 | **Hệ số ẩm chuồng** (14.121): lõi nhân hơi nước gà thải với `heSoAm(h, d)` từ hồ sơ `am_chuong {k, tuoi}` — cửa sổ tuổi [tuoi − 7, tuoi + 10], mép dưới 1/3 · 2/3, mép trên giảm 5 ngày, đo ≥ 14 ngày không áp gà < 14 ngày; k kẹp 1–2. Lượt kiểm tính hệ số đo = (AH trong − AH ngoài) × lưu lượng đang chạy / hơi nước gà mô hình, luôn hiện (khi chênh AH ≥ 3 g/m³); lưu được khi: ẩm trong đo bằng máy, ngoài đo Kestrel, không phải chuồng mẫu, sưởi tắt, cửa vách (không giàn / phun), ẩm 50–95%, chênh AH ≥ 3 g/m³, nhiệt đo lệch mô hình ≤ 1,5°C, không 'không khớp' / lệch lớn; người dùng xác nhận ổn định ≥ 20 phút, không nắng, quạt đo mặt, Kestrel cân bằng nhiệt. Lưu k = 1 + 0,8 × (đo − 1). App bỏ khi quá 12 ngày | lõi `heSoAm`, `heSoAmDo`; ẩm cao ngoài khô khi hệ số > 1 → mã `am_cao_do_chuong`; lượt kiểm `R.amDo`, nút `amLuu` (không cho lưu khi biến tần dưới f_min, lệch mô hình, gió vào chưa rõ, sai số > 25%, hệ số ≤ 1); hồ sơ `am_chuong` (gắn mốc Qmin / số gà / số quạt / biến tần — sửa thì hết hiệu lực) | Kestrel 3000 ±1°C / ±3% ẩm (NK); mô hình 14.120 (đoán dư làm gà lạnh); 80%, cửa sổ, 12 ngày, 3 g/m³, 1,5°C: quy ước | QU | 14.120, 14.121, anh duyệt 2/1/2027 |
| R-N14 | **Nhắc ẩm chuồng + giờ thải ẩm** (14.124, chỉ hiển thị, lõi không đổi): phạm vi chung (soát v1, như R-N12): ngoài < 20°C, gà > 7 ngày, không nồm (ẩm tuyệt đối ngoài < ở mục tiêu), gà không nóng (trừ nóng chỉ do ẩm: cảm nhận − target(tuổi, 70%) ≤ vùng trên, gà không há mỏ), không tunnel / giàn / phun (đang chạy hoặc nên chạy), không trạng thái không khớp (R-N10) hay lệch dự báo quá lớn mà bảng giữ cách đang chạy, không phải chuồng mẫu. (1) ẩm trong **chưa đo** (ước tính), ẩm ước tính ≥ ẩm mục tiêu thải ẩm theo tuổi → nhắc nhìn dấu hiệu nền (vón / dính chân, mùi khai cay mắt, đọng nước trần / vách, ẩm kế > mục tiêu + 5%) → có thì làm như R-G2 (tăng gió 1 nấc ≤ 2 × sàn, sưởi giữ mục tiêu khi tăng gió, không tắt sưởi lúc trời lạnh; chuồng không có / chưa khai máy sưởi: chỉ tăng khi chuồng không lạnh dưới mục tiêu), xử lý nền, đo ẩm rồi tính lại; gà lạnh (theo số / dồn cục) → làm ấm trước, đủ ấm rồi mới tăng gió (như R-N12); chênh ẩm tuyệt đối bây giờ < 1 g/m³ → chưa tăng gió, đợi giờ khô (cùng mốc với (2)); (2) khi có (1) hoặc ẩm **đo** > mục tiêu + 5%: từ dự báo Open-Meteo 24 giờ tới (chỉ trong bộ nhớ, quá 3 giờ không dùng; bỏ các giờ đã qua tới lúc bấm tính, cờ "mai" theo ngày lúc bấm tính; số ngoài đo tại chỗ thì giờ đầu thay bằng số đó), hiệu quả mỗi giờ e = dA / max(1, T trong − T ngoài) với dA = AH(mục tiêu, ẩm mục tiêu) − AH ngoài (dA < 1 g/m³ = 0) → khung giờ liền kề e ≥ 0,8 × lớn nhất (≤ 6 giờ), bảng đã chỉnh gió theo R-G2 thì chỉ nói giữ nấc của bảng; bây giờ còn làm khô thì chỉ gợi ý khi giờ tốt nhất ≥ 1,3 × trung bình 24 giờ và (bây giờ nằm trong khung, bây giờ không làm khô, hoặc rẻ hơn bây giờ ≥ 1,3 lần); cả 24 giờ dA < 1 → báo thêm gió gần như không làm khô | lượt kiểm (`nhacAm`, `gioThaiAm`, `doc24h`; tin Gửi chủ trại) | luật 14.38–14.39 (ẩm chuồng cao = trên ẩm mục tiêu thải ẩm); UGA Czarick (tăng gió thải ẩm trước / sau đợt mưa lạnh lúc khí ngoài khô hơn thì rẻ hơn; trời mát – ấm có thể phải gấp đôi thông gió tối thiểu; thải ẩm cần khí tươi + nhiệt + gió chuyển động); 20°C, 1 g/m³, 0,8, 6 giờ, 1,3: quy ước | QU | 14.122, 14.123, 14.124, anh duyệt 2/1/2027 |
| R-N7 | Bước 3 hỏi "Gió vào chuồng qua: Cửa vách / Đầu giàn (tunnel)"; kết luận ghi lý do cần sửa cụ thể | giao diện | — | — | Giá trị lưu không đổi (cua_vach / tunnel) |

## L. Cảm biến (`danhGiaCamBien`, quy ước 24/12)

Dải hợp lệ: T −10…55°C · ẩm 1–100% · CO₂ 300–10.000 ppm · NH₃ 0–100 ppm. Báo khi kéo dài 🟠 30 phút / 🔴 10 phút. Cảm biến đứng yên ≥ 30 phút → loại. Thời tiết nội suy trong 2 giờ. Tất cả là **QU**, chờ thông số thiết bị YF500.

---

## D. Chỗ lệch nguồn — anh đã quyết 25/12 (theo đề xuất sau chạy số thật, hồ sơ 14.108)

Kết quả: làm D1, D3 (cảnh báo), D4, D5, D6, D12; giữ quy ước D2, D7, D9; không thêm D8; D10 ghi chú; D11 anh sửa chỉ dẫn Project. Bảng dưới giữ nguyên phần phân tích ban đầu để đối chiếu.

| # | Chỗ lệch | Nguồn gốc nói gì | App đang làm | Phương án |
|---|---|---|---|---|
| **D1** | Giàn hẹn giờ (R-F6) | Cobb 2021: không chạy bơm theo đồng hồ chu kỳ. Ross 2025: bật / tắt không kiểm soát làm nhiệt dao động 4–6°C | Khuyên "bật 1 phút / nghỉ X phút" | (a) Giữ φ trong mô hình, nhưng **đổi cách khuyên** thành bật / tắt bơm theo nhiệt: "bật bơm khi đầu quạt > A°C, tắt khi < B°C", kèm dao động dự kiến → hợp Cobb. (b) Giữ nguyên, ghi rõ là quy ước trái Cobb. |
| **D2** | Trần ẩm 85–90% (R-F3, mới sửa 25/12) | Cobb broiler 2021: ≤ 85%. Ross 2025: tắt khi ẩm chuồng > 70%. Chỉ Cobb Breeder và MSU cho 85–90% | Hẹn giờ trong dải 85–90% khi mát hơn ≥ 1°C | (a) Về 85% như Cobb broiler; ẩm > 85% thì rút thời gian chạy (theo D1a) chứ không tắt hẳn. (b) Giữ 90% làm quy ước, ghi rõ trái Cobb broiler. Ross 70% đã bị loại từ 14.44. |
| **D3** | Ẩm ngoài > 75% (R-F11) | Cobb 2021 xếp "chạy bơm khi ẩm ngoài > 75%" vào lỗi thường gặp | Chưa có luật | (a) Thêm luật: ngoài > 75% không chạy giàn, trừ khi lõi tính mát hơn ≥ 1°C và ẩm chuồng ≤ 85% (ghi chú "Cobb khuyên đánh giá lại"). (b) Chỉ thêm câu cảnh báo. |
| **D4** | Gió thường theo tuổi (P-E1) | Cobb 2021: 0–5 ngày 0–0,3 · 5–14 ngày 0,3–0,5 · 14–21 ngày 0,5–1,8 m/s; không có hàng > 21 ngày | Dùng bảng bản cũ (0,3 / 0,5 / 0,875 / 3,0) | (a) Theo Cobb 2021 (cận trên; > 21 ngày giữ 0,875 / 3,0 làm quy ước) → gà 6–21 ngày được nhiều gió hơn trước khi vượt; bảng vàng sẽ đổi. (b) Giữ bản cũ, ghi rõ nguồn. |
| **D5** | Bật hẹn giờ 40 s (P-H1) | Cobb 2021: ngày 1 bật 45–60 s / nghỉ 240 s, chỉnh từng 10–15 s | 40 s (14.84) | (a) Nâng lên 45 s. (b) Giữ 40 s, ghi là quy ước theo UGA. |
| **D6** | Áp ném gió (P-D2) | Cobb 2021: rộng 12 m 25 Pa, 15 m 31 Pa → 14 m ≈ 29 Pa | 32,6 Pa (công thức suy từ UGA) | (a) Dùng bảng Cobb, nội suy theo bề rộng. (b) Giữ công thức. Ảnh hưởng: số cửa mở, Hz tối thiểu, lưu lượng quạt cửa vách. |
| **D7** | Giàn trước 25 ngày (R-F4) | Cobb 2021: không dùng giàn trước 25 ngày | Cho phép khi khí > mục tiêu + 2,8°C | (a) Giữ ngoại lệ (UGA: gà con nóng 5–10°F), ghi là quy ước có nguồn UGA. (b) Bỏ ngoại lệ. |
| **D8** | Thời điểm lên tunnel, chênh dọc chuồng | Cobb: lên tunnel khi vượt mục tiêu 2–3,5°C; chênh đầu giàn → đầu quạt ≤ 2,8°C. Ross: ở chuyển tiếp càng lâu càng tốt | Tunnel khi vượt vùng trên (+1°C); luật 6 không xét chênh dọc chuồng | Ghi nhận. Đề xuất thêm kiểm "chênh dọc chuồng ≤ 2,8°C" thành **cảnh báo** (không đổi lựa chọn). |
| **D9** | Ẩm mục tiêu thải ẩm (P-B7) | Cobb (thông gió tối thiểu): ẩm < 65%. Ross: 50–60% sau úm | Feed Academy 60 → 75% | (a) Giữ Feed Academy (đã chốt). (b) Trần 65% theo Cobb → thêm gió và sưởi mùa đông. |
| **D10** | Gió tầm gà con | Cobb < 0,3 m/s; Ross < 0,15 m/s | Theo Cobb (0,3) | Giữ Cobb; ghi Ross là mức chặt hơn. |
| **D11** | Chỉ dẫn Project đã cũ | — | Chỉ dẫn còn ghi "bật ≥ 60 s; chu kỳ 10 phút ngày 1–5, 5 phút từ ngày 6", "hồ sơ tới 14.83", "bảng vàng v4.1" | Anh sửa chỉ dẫn theo bảng này (14.84: 40 s, 5–10 phút; hồ sơ 14.107; bảng vàng v4.4). |
| **D12** | Trần UGA (P-E2) | Chưa tìm thấy trang UGA nêu đúng 1,5 / 2,5 / 3,0 | Mã dùng 3,4 m/s cho ≥ 29 ngày, hồ sơ ghi 3,0 | Gần như không ảnh hưởng (≥ 29 ngày dùng gió tối đa chuồng). Sửa về 3,0 cho khớp hồ sơ, hoặc tìm lại nguồn. |

## Quy ước em tự thêm (14.102–14.105)
Anh duyệt hồi tố ngày 25/12. Đã ghi vào bảng ở các mã: P-C8 (2.800), P-C9, P-G4, P-J5, R-K4, R-K5, R-K6, R-K7. Riêng R-F3 (trần 90%) phụ thuộc D2.

## Bước tiếp (theo 14.106)
1. Anh quyết D1–D12.
2. Chuyển các số trong bảng vào `tham-so.js`, mã đọc theo mã P / R. Thêm bài kiểm chặn số viết thẳng. Không đổi kết quả, trừ các mục D anh chọn đổi.
3. Lập bảng vàng lượt kiểm và bộ bất biến.
4. Gom lượt kiểm về một hàm quyết định.
