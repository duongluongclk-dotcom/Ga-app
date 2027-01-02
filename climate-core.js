/* climate-core.js — lõi tính tiểu khí hậu chuồng gà thịt (dùng chung App Tiểu khí hậu + SmartPoultry)
   Bộ luật 22/11/2026 (hồ sơ kỹ thuật 14.53–14.78). Không phụ thuộc DOM. Đơn vị SI.
   Nguồn: Cobb 2021 (mục tiêu, gió), Ross 308 PO 2022 (cân/cám), Ross Handbook 2025 T6.2 (sàn), Feed Academy (thải ẩm/CO₂, c gió, dốc ẩm),
   UGA (giàn, áp, gà nhỏ), CIGR 2002 (nhiệt gà), Combi-tunnel De Heus (cửa vách), Multifan 130 (quạt). "quy ước" = chưa có nguồn. */
(function (root) {
'use strict';
const VERSION = '2027-01-02.1';

/* ---------- Bảng chuẩn ---------- */
// Ross 308 PO 2022 as-hatched: [ngày] = [cân g, ăn g/ngày]
const ROSS_PO = [[44,0],[62,12],[81,16],[102,20],[125,24],[151,27],[181,31],[213,35],[249,39],[288,44],[330,48],[376,52],[425,57],[477,62],[533,67],[592,72],[655,77],[720,83],[789,88],[860,94],[935,100],[1012,105],[1092,111],[1174,117],[1258,122],[1345,128],[1434,134],[1524,139],[1616,145],[1710,150],[1805,156],[1901,161],[1999,166],[2097,171],[2196,176],[2296,180],[2396,185],[2496,189],[2597,193],[2697,197],[2798,201],[2898,204],[2998,207],[3097,211],[3197,213],[3295,216],[3393,219],[3490,221],[3586,223],[3681,225],[3776,227],[3869,229],[3961,230],[4052,231],[4142,233],[4230,233],[4318,234]];
// Feed Academy: hệ số gió c (°C/(m/s)) theo tuổi (sheet Chill-effect cột C), ≥35 ngày = 3
const CHILL = [8,8,7.55,7.1,6.65,6.2,5.75,5.3,5.2286,5.1571,5.0857,5.0143,4.9429,4.8714,4.8,4.6714,4.5429,4.4143,4.2857,4.1571,4.0286,3.9,3.8429,3.7857,3.7286,3.6714,3.6143,3.5571,3.5,3.4286,3.3571,3.2857,3.2143,3.1429,3.0714,3];
// Feed Academy: ẩm mục tiêu cho thải ẩm (dốc 60 → 75%), ≥ 21 ngày = 75
const RH_MOIST = [60,60,61,62,63,64,64,65,65,66,66,67,68,69,70,71,72,73,74,75,75];
// Cobb 2021: nhiệt mục tiêu theo tuổi × ẩm chuồng 30/40/50/60/70% (hàng 28 áp từ ngày 28 — quy ước)
const COBB21 = [[0,34,33,32,31,30],[7,32,31,30,29,28],[14,29,28,27,26,25],[28,25,24,23,22,21]];
// Ross Handbook 2025 Table 6.2: m³/giờ/con theo cân (kg)
const COBB_AP = [[10,20],[12,25],[15,31],[18,37],[21,43],[24,49]];   // Cobb 2021 mục 9.3: bề rộng chuồng (m) → áp cửa vách (Pa)
const ROSS_MV = [[0.05,0.09],[0.10,0.15],[0.20,0.26],[0.30,0.35],[0.40,0.43],[0.50,0.51],[0.60,0.59],[0.70,0.66],[0.80,0.73],[0.90,0.80],[1.00,0.86],[1.20,0.99],[1.40,1.11],[1.60,1.23],[1.80,1.34],[2.00,1.45],[2.20,1.56],[2.40,1.67],[2.60,1.77],[2.80,1.87],[3.00,1.97],[3.20,2.07],[3.40,2.16],[3.60,2.26],[3.80,2.35],[4.00,2.44],[4.20,2.53],[4.40,2.62],[4.60,2.71],[4.80,2.80],[5.00,2.89]];
// Bảng khả năng làm mát (T − T ướt bão hòa) — cột °C, hàng theo T ngoài (bảng anh gửi 16/11)
const POT_COLS = [1.7,2.8,3.9,5.0,6.1,7.2,8.3,9.4,10.6,11.7,12.8,13.9];
const POT_TAB = {21:[86,77,68,59,51,44,36,29,22,15],22:[86,77,69,61,53,45,38,31,24,18],23:[86,78,69,61,54,47,39,33,26,20],24:[87,78,70,63,54,48,41,34,28,22],26:[87,79,71,64,56,49,43,36,30,24],27:[87,79,72,64,57,50,44,38,32,26,20,16],28:[88,80,72,65,58,51,45,39,33,28,22,18],29:[88,80,73,66,59,52,46,40,35,29,24,19],30:[88,81,73,66,60,53,47,42,36,31,26,21],31:[88,81,74,67,61,54,48,43,37,32,27,22],32:[89,81,74,68,61,55,49,44,39,34,29,24],33:[89,82,75,68,62,56,50,45,40,35,30,25],34:[89,82,75,69,63,57,51,46,41,36,31,27],36:[89,82,76,69,63,58,52,47,42,37,32,28],37:[89,83,76,70,64,58,53,48,43,38,34,29],38:[89,83,77,70,65,59,54,49,44,39,35,30],39:[90,85,78,72,67,62,56,51,46,42,36,32],40:[90,85,78,72,67,62,56,52,47,43,38,33],41:[90,85,78,73,67,62,57,52,47,43,39,34],42:[90,85,78,73,67,62,57,53,48,44,40,35],43:[91,85,79,73,68,63,57,53,49,45,41,37]};
const INLET_TYPES = {1350:1350,1450:1450,2500:2500,3000:3000};   // Combi De Heus "in practice" m³/h/cửa
const CP = 0.335;   // W/(m³/h·K)

/* ---------- Tiện ích & tâm trắc ---------- */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function interp(t,x){ if(x<=t[0][0]) return t[0][1]; for(let i=1;i<t.length;i++){ if(x<=t[i][0]){const [a,b]=t[i-1],[c,d]=t[i]; return b+(d-b)*(x-a)/(c-a);} } return t[t.length-1][1]; }
const AH=(T,RH)=>13.24*RH/(T+273.15)*Math.exp(17.42*T/(T+239.7));          // g/m³ (Feed Academy)
const RHof=(T,ah)=>ah/AH(T,100)*100;
function wetbulb(T,RH){ return T*Math.atan(0.151977*Math.sqrt(RH+8.313659))+Math.atan(T+RH)-Math.atan(RH-1.676331)+0.00391838*Math.pow(RH,1.5)*Math.atan(0.023101*RH)-4.686035; } // Stull 2011
function potRow(row,rh){ const p=row.map((r,i)=>[r,POT_COLS[i]]); if(rh>=p[0][0]) return Math.max(0,POT_COLS[0]*(100-rh)/(100-p[0][0]));
  for(let i=1;i<p.length;i++){ const [r1,c1]=p[i-1],[r2,c2]=p[i]; if(r2<=rh&&rh<=r1) return c1+(c2-c1)*(r1-rh)/(r1-r2);} return p[p.length-1][1]; }
function potential(T,rh){ const ks=Object.keys(POT_TAB).map(Number).sort((a,b)=>a-b); T=clamp(T,ks[0],ks[ks.length-1]);
  for(let i=1;i<ks.length;i++){ const a=ks[i-1],b=ks[i]; if(a<=T&&T<=b){ const f=b>a?(T-a)/(b-a):0; return potRow(POT_TAB[a],rh)*(1-f)+potRow(POT_TAB[b],rh)*f; } } return potRow(POT_TAB[ks[ks.length-1]],rh); }
const eta15=v=>{ const V=v*196.85; return -5e-7*V*V+4e-5*V+0.7918; };      // UGA hiệu suất giàn 15 cm
function rhOfCooled(To,RHo,Tp){ const Tw=wetbulb(To,RHo); let lo=1,hi=100; for(let k=0;k<30;k++){ const m=(lo+hi)/2; if(wetbulb(Tp,m)<Tw) lo=m; else hi=m; } return (lo+hi)/2; }

/* ---------- Gà theo tuổi ---------- */
function bird(d){ d=clamp(Math.round(d),1,56); const [W,F]=ROSS_PO[d]; return { d, W, F, c: CHILL[Math.min(d,35)], RHm: RH_MOIST[Math.min(d,20)] ?? 75, m: W/1000 }; }
function cobbT(d,rh){ rh=clamp(rh,30,70); const i=Math.min(3,Math.floor((rh-30)/10)), f=(rh-30-10*i)/10;
  const col=c=>{ if(d>=28) return COBB21[3][c]; for(let k=1;k<COBB21.length;k++){ const a=COBB21[k-1],b=COBB21[k]; if(d<=b[0]) return a[c]+(b[c]-a[c])*(d-a[0])/(b[0]-a[0]); } };
  return i<4 ? col(1+i)+(col(2+i)-col(1+i))*f : col(5); }
function target(d,rh){ return rh<=70 ? cobbT(d,rh) : cobbT(d,70)-1.2*(rh-70)/10; }        // luật 1 (F10 trên 70%)
function rT(T){ if(T>=37.8) return 0; const f=t=>t<=31?1-(t-24)/14:0.5-0.0735*(t-31); return clamp(f(Math.max(T,24))/f(29.4),0,1); }
function windCurve(c,v){ const e=v<=1?c*v:c*Math.pow(v,0.681); return Math.min(e,6); }   // 14.10, trần 6°C
function feel(T,v,d,k=1){ return T-windCurve(bird(d).c,k*v)*rT(T); }
// Đường đặc tính quạt (hồ sơ 11.12): Multifan 130 cm 3 pha 50 Hz V4D13A0M11036 — 46.700 / 40.700 / 35.000 m³/h @ 0 / 30 / 50 Pa,
// khớp bậc 2 Q = 46.700 − 149·P − 1,7·P². Quạt của chuồng = đường này co giãn qua 1 điểm người dùng nhập (A1, 14.85).
// Ngoài 0–50 Pa (vd chạy dưới tần số tối thiểu) là ngoại suy theo cùng đường bậc 2, tới 0 ở ~127 Pa (quạt không còn đẩy được).
const fShape=P=>Math.max(0,46700-149*Math.max(0,P)-1.7*Math.max(0,P)*Math.max(0,P));
// Cửa vách giữ áp ném gió (Pthrow) bằng độ mở cửa → lưu lượng 1 quạt ở tần số hz tính theo luật quạt KÈM ÁP:
// Q(n) = n · Q₅₀Hz(P/n²) × 0,94 khi n < 1 (hồ sơ 11.12–11.13; khớp catalog 80%: 27.000 m³/h @30 Pa). Qmin người dùng nhập = lưu lượng ở 30 Pa.
function fanVach(h,hz){ const n=clamp(hz/50,0.2,1); return n*h.fans.Qmin*fShape(h.Pthrow/(n*n))/fShape(30)*(n<1?0.94:1); }
// Tunnel: áp chuồng (giàn + thân chuồng) ~ tỉ lệ bình phương tổng lưu lượng (UGA 11.9; dạng P = K·Q² — quy ước), chốt ở điểm đủ quạt:
// Qtun người dùng nhập = lưu lượng 1 quạt khi chạy đủ số quạt, ở áp PTUN0 = 35 Pa (Combi VN 38.000 m³/h ≈ Multifan @~35 Pa, 11.12 — quy ước).
// Chạy ít quạt → áp thấp → mỗi quạt ra nhiều gió hơn (A4, 14.85). Trả TỔNG lưu lượng của N quạt ở hz.
const PTUN0=35;
function tunQ(h,N,hz){ if(!(N>0)) return 0; const n=clamp((hz||50)/50,0.2,1), k=n<1?0.94:1, NF=h.fans.n, Qd=h.fans.Qtun, K=PTUN0/Math.pow(NF*Qd,2);
  const q1=P=>N*n*Qd*fShape(P/(n*n))/fShape(PTUN0)*k;            // tổng lưu lượng N quạt nếu áp là P
  let lo=0, hi=q1(0); for(let i=0;i<50;i++){ const Q=(lo+hi)/2; if(q1(K*Q*Q)>=Q) lo=Q; else hi=Q; } return lo; }
// Tần số (Hz) để N quạt cấp đúng Q; trả số thực, người gọi làm tròn / kẹp tần số tối thiểu.
function hzFor(h,Q,N,vach){ const f=z=>vach?N*fanVach(h,z):tunQ(h,N,z); let lo=10, hi=50; if(f(50)<=Q) return 50;
  for(let i=0;i<40;i++){ const z=(lo+hi)/2; if(f(z)>=Q) hi=z; else lo=z; } return hi; }
function fsCIGR(T){ return interp([[15.6,0.72],[21.1,0.63],[26.7,0.47]],T); }
const qsBird=(m,T)=>10.62*Math.pow(m,0.75)*fsCIGR(T);                                 // W/con nhiệt hiện (CIGR 2002)
const upperBand=d=>d<10?2.8:1.0;                                                         // luật 1
// D4 (anh duyệt 25/12, 14.108): gió thường theo Cobb 2021 (cận trên bảng gió tối đa): 0–5 ngày 0,3 · 5–14 ngày 0,5 · 14–21 ngày 1,8 m/s.
// Cobb 2021 không có hàng > 21 ngày: 22–28 ngày giữ 1,8 (gió không giảm khi gà lớn — quy ước), từ 29 ngày 3,0 (Cobb bản cũ).
const cobbWind=d=>d<=5?0.3:d<=14?0.5:d<=28?1.8:3.0;
// D12 (25/12): ≥ 29 ngày 3,0 m/s cho khớp hồ sơ 14.40 (gà ≥ 29 ngày dùng gió tối đa chuồng nên ít khi dùng tới)
const ugaWind=d=>d<=14?1.5:d<=28?2.5:3.0;
function vsat(d){ const x=6/bird(d).c; return x<=1?x:Math.pow(x,1/0.681); }

/* ---------- Thang mức (luật 13, quy ước) ---------- */
function level(lech,d,chamTran){
  const up=upperBand(d); let lv='trong_muc_tieu', phia=null;
  if(lech>up){ phia='nong'; const x=lech-up; lv=x<=1?'theo_doi':x<=3?'can_chu_y':'khan'; if(chamTran&&lv==='can_chu_y') lv='khan'; }
  else if(lech<-1){ phia='lanh'; const chick=d<10; lv=lech>=-3?(chick?'can_chu_y':'theo_doi'):(chick?'khan':'can_chu_y'); }
  return { muc:lv, phia, lech:Math.round(lech*10)/10, cham_tran:!!chamTran };
}

/* ---------- Hồ sơ chuồng mặc định an toàn ---------- */
function house(p){ p=p||{}; const miss=[];
  // số dương hữu hạn mới dùng; còn lại (trống, 0, âm, chữ) → mặc định an toàn + ghi "chưa có thông số"
  const pos=(x,def,key)=>{ const v=+x; if(x!=null&&x!==''&&isFinite(v)&&v>0) return v; miss.push(key); return def; };
  const h={ W:pos(p.W,14,'chuong.rong'), L:pos(p.L,90,'chuong.dai'), H:pos(p.H,2.0,'chuong.cao'), N:pos(p.N,12600,'chuong.so_ga'),
    fans:{ n:Math.max(1,Math.round(pos(p.fans?.n,9,'quat.so_luong'))), Qmin:pos(p.fans?.Qmin,40700,'quat.luu_luong_cua_vach'), Qtun:pos(p.fans?.Qtun,38000,'quat.luu_luong_tunnel'), vfd:!!p.fans?.vfd },
    pad:{ area:pos(p.pad?.area,60,'gian.dien_tich') },
    fog:{ co:!!p.fog?.co, phiMax:p.fog?.phiMax??0.6 },                 // quy ước φ 0,6
    heater:{ kw:p.heater?.kw??null },                                  // null = chưa có thông số → giữ sàn (luật 4)
    inlets:{ n:p.inlets?.n??null, len:p.inlets?.len??1.2, maxOpen:p.inlets?.maxOpen??0.075, type:p.inlets?.type??3000, swSlaughter:p.inlets?.sw??3.2 },
    tight:p.tight??10, U:p.U??0.5, missing:miss };
  if(!(h.heater.kw>=0)) h.heater.kw=null;
  { const ni=h.inlets.n; h.inlets.n=(ni==null||ni===''||!(+ni>=0))?null:Math.round(+ni); }   // 0 = chuồng không có cửa vách (khác ô trống)
  if(!(h.inlets.len>0)) h.inlets.len=1.2; if(!(h.inlets.maxOpen>0)) h.inlets.maxOpen=0.075;
  if(h.heater.kw==null) h.missing.push('may_suoi.kw'); if(h.inlets.n==null) h.missing.push('cua_vach.so_luong');
  // 14.120–14.121 (anh duyệt 2/1/2027): hệ số ẩm chuồng đo tại trại — chuồng thật ẩm hơn mô hình (nền ướt, núm uống rò) — nhân vào hơi nước gà thải.
  // { k: hệ số đã lưu (1–2; bên gọi lưu 1 + 0,8 × (đo − 1)), tuoi: ngày tuổi lúc đo }. Không có / sai → null = ×1 (như cũ). Áp theo tuổi: heSoAm(h, d).
  { const a=p.am_chuong, k=a?+a.k:NaN, t=a?+a.tuoi:NaN; h.amChuong=(a&&isFinite(k)&&k>0&&isFinite(t)&&t>=1)?{ k:Math.min(2,Math.max(1,k)), tuoi:Math.round(t) }:null; }
  h.A=h.W*h.H; h.floor=h.W*h.L; h.Aenv=2*(h.W+h.L)*h.H+h.W*h.L; h.leak=h.tight*1e-4*h.floor;
  // D6 (anh duyệt 25/12, 14.108): áp ném gió theo bảng Cobb 2021 mục 9.3 (rộng 10/12/15/18/21/24 m → 20/25/31/37/43/49 Pa),
  // nội suy theo bề rộng; hẹp hơn 10 m giữ 20 Pa (không ngoại suy); trần 37 Pa giữ như luật 11 (chuồng rộng hơn: quạt tuần hoàn).
  h.Pthrow=Math.min(interp(COBB_AP,h.W),37);
  h.fmin=50*Math.sqrt(h.Pthrow/50);                                        // luật 9
  h.qv=fanVach(h,50);                                                      // 1 quạt cửa vách 50 Hz ở áp ném gió
  h.vmax=tunQ(h,h.fans.n,50)/(h.A*3600);
  // Cửa vách: thiết kế De Heus (khối gà xuất × 4 m³/h/kg ÷ công suất 1 cửa) và sức chứa thực
  h.inletDesignQ=h.N*h.inlets.swSlaughter*4; h.inletDesignN=Math.ceil(h.inletDesignQ/(INLET_TYPES[h.inlets.type]||3000));
  // 1 cửa theo chuẩn thiết bị (anh chốt 20/12): lưu lượng 1 cửa mở hết = công suất loại cửa (Combi De Heus "in practice"),
  // không suy từ dài × độ mở; độ mở tối đa (cm) chỉ để quy đổi % mở ra khe tời. Chưa có số cửa → giả định đúng số cửa thiết kế.
  h.inletDoorQ=INLET_TYPES[h.inlets.type]||3000;
  h.inletDoorA=h.inletDoorQ/(13717*Math.sqrt(h.Pthrow/24.9));
  h.inletCapQ=(h.inlets.n??h.inletDesignN)*h.inletDoorQ + h.leak*13717*Math.sqrt(h.Pthrow/24.9);
  return h; }

/* ---------- Hệ số ẩm chuồng (14.121) ---------- */
// Áp cho tuổi [tuoi − 7, tuoi + 10] (cùng lứa — bên gọi bỏ khi quá hạn ngày); mép dưới 1/3, 2/3; mép trên giảm dần 5 ngày (tuoi + 6 … tuoi + 10: 5/6 … 1/6)
// để gió không tụt mạnh khi hệ số hết hạn (soát 14.121 v1);
// đo lúc gà ≥ 14 ngày thì không áp cho gà < 14 ngày (nền mới / quây úm). Mô hình 14.120: đoán dư làm gà lạnh nên chỉ áp trong cửa sổ này.
function heSoAm(hp,d){ const h=hp&&hp.A?hp:house(hp), a=h.amChuong; if(!a||!(a.k>1)) return 1;
  const t=a.tuoi, lo=t-7, hi=t+10; if((t>=14&&d<14)||d<lo||d>hi) return 1;
  const w=Math.min(1,(d-lo+1)/3,(hi-d+1)/6); return 1+(a.k-1)*w; }
// Hệ số đo từ một lần đo: hơi nước thật (ẩm tuyệt đối trong − ngoài) × lưu lượng thực / hơi nước gà theo mô hình (Feed Academy).
// Trả { k_do, k_luu (= 1 + 0,8 × (k_do − 1), kẹp 1–2), dA (g/m³), sai (± hệ số do máy đo ±1°C / ±3% ẩm, Kestrel 3000) } hoặc null khi số vào sai.
function heSoAmDo(hp,d,To,RHo,Q,Tm,RHm){ const h=hp&&hp.A?hp:house(hp), b=bird(d);
  if(![To,RHo,Q,Tm,RHm].every(x=>isFinite(x))||!(Q>0)||RHm<=0||RHm>100||RHo<=0||RHo>100) return null;
  const Hm=(b.F*1.8-0.3*b.F+1+0.12*b.F)/24*h.N, ahO=AH(To,RHo), dA=AH(Tm,RHm)-ahO, k=dA*Q/Hm;
  const e=Math.max(...[[1,3],[1,-3],[-1,3],[-1,-3]].map(([x,y])=>Math.abs((AH(Tm+x,Math.min(100,Math.max(1,RHm+y)))-ahO)*Q/Hm-k)));
  return { k_do:k, k_luu:Math.min(2,Math.max(1,1+0.8*(k-1))), dA, sai:e }; }

/* ---------- Khuyến cáo theo ngày tuổi + thời tiết (mô hình) ---------- */
function recommend(hp,d,To,RHo,opt){
  opt=opt||{}; const h=hp.A?hp:house(hp); const b=bird(d), UP=upperBand(d), NB=h.N, m=b.m, F=b.F;
  const H=heSoAm(h,d)*(F*1.8-0.3*F+1+0.12*F)/24, Tt60=cobbT(d,60), Qb=NB*qsBird(m,Tt60)+(opt.extraW||0), ahO=AH(To,RHo);
  // A2 (anh chốt 24/12, 14.85): sàn CO₂ = lưu lượng giữ CO₂ ≤ 3.000 ppm (Cobb: tối đa 3.000 bất kỳ lúc nào), CO₂ gà thải theo CIGR
  // (0,185 m³/kWh tổng nhiệt — cùng công thức số CO₂ hiển thị), ngoài trời 420 ppm. Bỏ công thức Feed Academy và hệ số nhiệt ngoài.
  const co2kg=10.62*Math.pow(m,0.75)/1000*0.185/(3000-420)*1e6/m, ross=interp(ROSS_MV,m)/m, base=Math.max(co2kg,ross);
  const K=AH(Tt60,b.RHm)-ahO, vh=K>0?H/K/b.W*1000:null;
  const QF=h.qv, NF=h.fans.n;
  let Qmin=Math.max(base, vh?Math.min(vh,2*base):0)*NB*m;
  const out={ tuoi:d, ngoai:{t:To,rh:RHo}, san:{ m3kgh:base, co2:co2kg, ross, am:vh, Q:Qmin }, ghi_chu:[], thieu_thong_so:h.missing.slice(), he_so_am:heSoAm(h,d) };
  const mixed=(Q,heat=0)=>{ const Ti=To+(Qb+heat)/(CP*Q+h.U*h.Aenv); return [Ti, Math.min(100,RHof(Ti,ahO+H*NB/Q))]; };
  // gió thực cấp được (lỗi 1, 14.82): hẹn giờ có thời gian bật tối thiểu nên có thể nhiều hơn nhu cầu
  const QE=Q=>{ const t=henGio(h,Q); return t?Math.max(Q,t.Q):Q; };
  let [T0,R0]=mixed(QE(Qmin)), g0=feel(T0,0,d)-target(d,R0);
  if(g0<=UP){                                   // ---- tối thiểu / sưởi (luật 3, 4, 8)
    // luật 4 (sửa lỗi 4, 14.82): ẩm chuồng xét ở trạng thái SAU khi sưởi — nhiệt mục tiêu −0,5 tại ẩm mục tiêu thải ẩm.
    // Tăng gió liên tục vừa đủ đưa ẩm về RHm, tối đa 2 × sàn ("tăng gió tới 2 × sàn"); ngoài ẩm hơn trạng thái đó (nồm) thì không tăng.
    // Chỉ khi "lạnh": chuồng không sưởi ở sàn thấp hơn Ts (cần sưởi). Ẩm xét ở Ts (sưởi giữ nhiệt) → càng nhiều gió càng khô (đơn điệu).
    // Chuyển tiếp liên tục (quy ước): lạnh dưới Ts 0…1°C thì ẩm đích đi từ 100% về RHm → gió thải ẩm tăng dần, không bật/tắt theo ngưỡng.
    // (dùng gió thực "trơn": sàn hẹn giờ 45 s/10 phút nhưng bỏ phần làm tròn giây — làm tròn làm quyết định nhảy qua lại)
    const zT=h.fans.vfd?Math.min(50,Math.ceil(h.fmin-1e-9)):50, QS=Q=>Math.max(Q, fanVach(h,zT)*ON_MIN/CY_MAX);
    let dry=false; const Qsan=Qmin, Ts=target(d,b.RHm)-0.5, dA=AH(Ts,b.RHm)-ahO, Qcap=Math.max(Qsan,2*base*NB*m);
    const lanh=Ts-mixed(QS(Qsan))[0], rhAt=Q=>Math.min(100,RHof(Ts,ahO+H*NB/QS(Q)));
    // 14.121: chuồng ướt theo hệ số ẩm (ẩm ở Ts, mức sàn, vượt ẩm mục tiêu; ngoài lạnh hơn Ts) — dùng ở giuTs bên dưới
    const amUot=heSoAm(h,d)>1 && To<Ts && rhAt(Qsan)>b.RHm;
    const RHd=b.RHm+(100-b.RHm)*(1-Math.min(1,Math.max(0,lanh)));
    if(lanh>0 && dA>0 && rhAt(Qsan)>RHd){
      let lo=Qsan, hi=Qcap;
      if(rhAt(hi)<=RHd) for(let k=0;k<40;k++){ const q=(lo+hi)/2; if(rhAt(q)<=RHd) hi=q; else lo=q; }
      if(hi>Qsan*1.001){ Qmin=hi; dry=true; }
    }
    [T0,R0]=mixed(QE(Qmin)); g0=feel(T0,0,d)-target(d,R0); let heat=0, heatNeed=0, thieuSuoi=false;
    const solveHeat0=Q=>{ let lo=0,hi=400000; for(let k=0;k<50;k++){ const x=(lo+hi)/2; const [Ti,Ri]=mixed(Q,x); if(feel(Ti,0,d)-target(d,Ri)<-0.5) lo=x; else hi=x; } return hi; };
    // 14.121 soát v1 Chặn 2: lạnh (ngoài < Ts, ngoài khô hơn trạng thái đích) + chuồng ướt (amUot) ở mức gió thải ẩm mà khí < Ts
    // → "sưởi giữ mục tiêu" ở ẩm mục tiêu thải ẩm (Ts), không để F10 tra ở ẩm chưa xử lý coi là đạt (cùng ý R-N11 của lượt kiểm). Có hai nghiệm F10
    // (không sưởi – ẩm cao – mục tiêu hạ / sưởi – khô hơn) thì chọn nghiệm sưởi. Chưa có kW / máy không đủ: lùi gió như luật 3.
    // Chỉ áp khi có hệ số ẩm chuồng (×1: bảng vàng v4.5 giữ nguyên — áp cho cả ×1 làm đổi ca #3, #8: chờ anh quyết, 14.121).
    const giuTs=amUot && dA>0 && T0<Ts, heatTs=Q=>{ const Ti=mixed(Q)[0]; return Math.max(0,(CP*Q+h.U*h.Aenv)*(Ts-Ti)); };
    const solveHeat=Q=>giuTs?Math.max(solveHeat0(Q),heatTs(Q)):solveHeat0(Q);
    if(giuTs) out.ghi_chu.push('suoi_giu_muc_tieu_am_cao');
    if(g0<-0.5 || giuTs){                                                     // một ngưỡng: sưởi vừa đủ giữ lệch −0,5 → sưởi tăng dần từ 0 (soát vòng 2)
      let need=solveHeat(QE(Qmin)); const HC=h.heater.kw==null?Infinity:h.heater.kw*1000;
      if(dry && (need>HC || h.heater.kw==null)){                   // sưởi không đủ / chưa có kW → lùi gió về mức máy sưởi giữ được, không dưới sàn (luật 3)
        let lo=Qsan, hi=Qmin; if(h.heater.kw==null||solveHeat(QE(Qsan))>HC) hi=Qsan; else for(let k=0;k<30;k++){ const q=(lo+hi)/2; if(solveHeat(QE(q))<=HC) lo=q; else hi=q; }
        Qmin=h.heater.kw==null?Qsan:lo; dry=Qmin>Qsan*1.001; need=solveHeat(QE(Qmin));
        out.ghi_chu.push(h.heater.kw==null?'chua_co_thong_so_suoi':(dry?'thieu_suoi_tang_gio_am_mot_phan':'thieu_suoi_khong_tang_gio_am')); }
      heatNeed=need; heat=Math.min(need,HC); thieuSuoi=need>HC+1; if(thieuSuoi) out.ghi_chu.push('thieu_suoi');
      [T0,R0]=mixed(QE(Qmin),heat);
    }
    const tg=henGio(h,Qmin), fc=tg?null:fansCont(h,Qmin,true), Qt=tg?QE(Qmin):fansQ(h,fc,true); if(fc) noteFans(out,Qmin,Qt);
    const lech=feel(T0,0,d)-target(d,R0);
    if(tg&&tg.thua) out.ghi_chu.push('quat_toi_thieu_qua_to');   // bật 45 s trong chu kỳ 10 phút vẫn thừa gió so với nhu cầu
    Object.assign(out,{ che_do: heat>0?'suoi_toi_thieu':'toi_thieu', tang_gio_am:dry, Q:Qmin, Q_thuc:Qt,
      quat: tg ? { kieu:'hen_gio', chu_ky_s:tg.T1+tg.T2, T1_s:tg.T1, T2_s:tg.T2, so_quat:1, hz:tg.hz, nhu_cau:Qmin/QF } : fc,
      gio:0, gian:null, suoi_kw: heat/1000, suoi_can_kw: heatNeed/1000, khi:{t:T0,rh:R0}, muc_tieu:target(d,R0), cam_nhan:feel(T0,0,d),
      lech, vi_tri:'giua_chuong', cua:inlets(h, tg?fanVach(h,tg.hz):Qt), co2: 420+NB*10.62*Math.pow(m,0.75)/1000*0.185/(tg?Qt:Qmin)*1e6 });
    if(d<=7 && R0<50) out.ghi_chu.push('kho_ga_con');
    if(R0>b.RHm+5 && d>7) out.ghi_chu.push(heSoAm(h,d)>1 && dA>0 ? 'am_cao_do_chuong' : 'am_cao_do_thoi_tiet');          // A3: mốc theo ẩm mục tiêu của tuổi (+5%); 14.121: ngoài khô mà hệ số ẩm > 1 → ẩm do chuồng
    out.muc=level(lech,d,false); if(thieuSuoi) out.muc.thieu_suoi=true; return out;
  }
  // ---- chuyển tiếp qua cửa vách (≤ 50% quạt; giới hạn sức chứa cửa; thêm gió qua giàn khi hết cửa — 14.75)
  function trans(force){
    const Qcap=Math.min(0.5*NF*QF, h.inletCapQ), notes=[];
    for(let i=0;i<=60;i++){
      const Q=Qmin*Math.pow(Math.max(Qcap,Qmin)/Qmin,i/60); const [Ti,Ri]=mixed(Q); const gp=feel(Ti,0,d)-target(d,Ri);
      if(gp<=UP || (force&&i===60)){
        let Qp=0, T=Ti, R=Ri, g=gp;
        // chuyển tiếp chạm trần (cửa vách hết sức chứa hoặc đã ½ số quạt) mà vẫn nóng → gió qua giàn (bơm tắt) tới khi đầu giàn chạm MT−2.
        // (trước 24/12 chỉ xét khi cửa vách là nút thắt → đổi lưu lượng quạt chút ít làm khuyến cáo nhảy giữa có/không gió qua giàn)
        const doorCap=h.inletCapQ<0.5*NF*QF;
        if(gp>UP){
          for(let k=1;k<=120;k++){ const Qt=Qcap+k*0.05*QF; if(Qt>NF*QF) break; const vp=(Qt-Qcap)/(h.A*3600);
            if(feel(To,vp,d)-target(d,RHo)<-2) break; const [Tk,Rk]=mixed(Qt); Qp=Qt-Qcap; T=Tk; R=Rk; g=feel(Tk,0,d)-target(d,Rk); if(g<=UP) break; }
          if(Qp>0) notes.push(doorCap?'mo_them_gio_qua_gian':'nua_quat_them_gio_qua_gian');
          else notes.push(doorCap?'thieu_cua_vach':'nua_quat_dau_gian_lanh');      // không thêm được gió qua giàn: đầu giàn sẽ lạnh dưới MT −2
          if(g>UP && doorCap) notes.push('thieu_cua_vach_so_thiet_ke');
        }
        const Qv=Q+Qp, tg=henGio(h,Qv);                               // hẹn giờ theo luật 8 sửa (14.84)
        if(tg && tg.Q>Qv*1.001){ [T,R]=mixed(tg.Q); g=feel(T,0,d)-target(d,R); }  // bật tối thiểu cấp nhiều gió hơn nhu cầu → tính theo gió thực
        const fc=tg?null:fansCont(h,Qv,true), Qd=tg?Math.max(Qv,tg.Q):fansQ(h,fc,true);
        if(fc){ if(Qd<Qv*0.9) notes.push('so_quat_nguyen_thieu_gio'); else if(Qd>Qv*1.1) notes.push('so_quat_nguyen_thua_gio'); }
        const r={ che_do:'chuyen_tiep', Q:Qv, Q_thuc:Qd, Q_qua_gian:Qp,
          quat: tg ? { kieu:'hen_gio', chu_ky_s:tg.T1+tg.T2, T1_s:tg.T1, T2_s:tg.T2, so_quat:1, hz:tg.hz, nhu_cau:Qv/QF } : fc,
          gio:0, gian:null, suoi_kw:0, khi:{t:T,rh:R}, muc_tieu:target(d,R), cam_nhan:feel(T,0,d), lech:g, vi_tri:'giua_chuong', cua:inlets(h, tg?fanVach(h,tg.hz):Math.max(1,Qd-Qp)),
          cham_tran:g>UP, muc:level(g,d,g>UP), _notes:notes };
        if(R>b.RHm+5 && d>7) notes.push('am_cao_do_thoi_tiet');
        return r;
      }
    }
    return null;
  }
  const useTrans=r=>{ const notes=r._notes; delete r._notes; Object.assign(out,r); out.ghi_chu.push(...notes); return out; };
  // ---- tunnel + làm mát bay hơi (luật 5, 6, 7)
  const Tw=wetbulb(To,RHo), pot=potential(To,RHo), FOG=d<10 && h.fog.co;
  const tun=(v,phi)=>{ const Q=v*h.A*3600; let Tp=To, ahp=ahO;
    if(phi>0){ Tp=To-phi*(FOG?1:eta15(Q/3600/h.pad.area))*pot; ahp=AH(Tp,rhOfCooled(To,RHo,Tp)); }
    const Rp=Math.min(100,RHof(Tp,ahp)), Tf=Tp+Qb/(CP*Q), Rf=Math.min(100,RHof(Tf,ahp+H*NB/Q)), Ti=Tp+0.5*Qb/(CP*Q), Ri=Math.min(100,RHof(Ti,ahp+0.5*H*NB/Q));
    return { v, phi, Tp, Tf, Ti, Ri, Rf, gin:feel(Tp,v,d)-target(d,Rp), gfan:feel(Tf,v,d)-target(d,Rf), gap:feel(Ti,v,d)-target(d,Ri) }; };
  const VMIN=tunQ(h,1,h.fans.vfd?30:50)/(h.A*3600);                       // 1 quạt × 30 Hz (có biến tần) hoặc 1 quạt chạy hết, áp tunnel theo số quạt (A4)
  const cap=Math.min(d>=29?h.vmax:Math.min(ugaWind(d),vsat(d)),h.vmax), vn=Math.max(Math.min(cobbWind(d),cap),VMIN);
  const key=x=>[Math.max(x.gfan,UP),x.v]; const better=(x,y)=>!y||key(x)[0]<key(y)[0]||(key(x)[0]===key(y)[0]&&key(x)[1]<key(y)[1]);
  const pmin=v=>{ const vpad=v*h.A/h.pad.area; const [tp,td]=drying(vpad,pot); return phiAvg(1,td,tp,td); };
  function search(vlo,vhi,pads,rhMax=85){ let bb=null;
    for(let j=Math.round(vlo*100);j<=Math.round(vhi*100);j++){ const v=Math.max(j/100,VMIN); if(v>vhi+1e-9&&v>VMIN) break;
      let plist;
      if(FOG) plist=pads.length===1&&pads[0]===0?[0]:[0,...Array.from({length:20},(_,k)=>+(h.fog.phiMax*(k+1)/20).toFixed(3))];
      else { const pm=pmin(v); plist=[...new Set([...pads.filter(p=>p===0||p>=pm), ...(pads.length>1||pads[0]!==0?[+pm.toFixed(3)]:[])])].sort((a,b)=>a-b); }
      for(const phi of plist){ const r=tun(v,phi); if(r.gin<-2) continue; const rm=Math.max(r.Ri,r.Rf); if(phi>0&&rm>85&&(rm>rhMax||phi>=0.999)) continue; if(r.gfan<=UP) return r; if(better(r,bb)) bb=r; } }
    return bb; }
  const PADS=[0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1.0];
  let padok=To>=28, best=null; const r1=search(0.05,vn,[0]);
  if(r1&&r1.gfan<=UP) best=r1; else {
    padok=padok&&(d>=25||tun(vn,0).Ti-target(d,60)>=2.8);
    const cands=[r1,search(0.05,cap,[0])]; if(padok){ cands.push(search(0.05,vn,PADS)); cands.push(search(0.05,cap,PADS)); }
    const cs=cands.filter(Boolean); if(!cs.length) return useTrans(trans(true));
    best=cs.reduce((a,x)=>better(x,a)?x:a,null);
    if(best.gfan>UP){ const o=trans(false); if(o) return useTrans(o); }
    if(d>=29&&best.gfan>UP){ const r=search(h.vmax,h.vmax,padok?[0,...PADS]:[0]); if(r) best=r; }
    // luật 7 sửa (14.102, anh duyệt 25/12): ẩm chuồng 85–90% (ẩm ngoài cao, trời nóng ≥ 28°C) → giàn chỉ hẹn giờ ON/OFF, khi mát hơn
    // cách tốt nhất giữ ≤ 85% ít nhất 1°C (quy ước, bù rủi ro nền ướt); > 90% không giàn (MSU P2774: 85–90% gà khó thải nhiệt hô hấp).
    // Trần 90% là quy ước. Không áp cho phun sương gà con (φ mịn, tự giữ được ≤ 85%).
    if(padok&&!FOG&&best.gfan>UP){ const c9=[search(0.05,vn,PADS,90),search(0.05,cap,PADS,90)]; if(d>=29) c9.push(search(h.vmax,h.vmax,PADS,90));
      const b9=c9.filter(x=>x&&x.phi>0).reduce((a,x)=>better(x,a)?x:a,null);
      if(b9&&Math.max(best.gfan,UP)-Math.max(b9.gfan,UP)>=1-1e-9){ best=b9; best.am85=Math.max(b9.Ri,b9.Rf)>85; } }
    // Tunnel vẫn vượt vùng trên vì thêm gió sẽ làm đầu giàn lạnh hơn MT−2 (ngoài lạnh) → so với chuyển tiếp
    // ở sức chứa cửa vách (+ gió qua giàn, 14.75), chọn cách mát hơn tại chỗ tính mức (luật 5, 6, 8; đệm 0,5°C)
    if(best.gfan>UP && tun(cap,0).gin<-2){ const o=trans(true); if(o && o.lech<best.gfan-0.5) return useTrans(o); }
  }
  const v=best.v, Q=v*h.A*3600; let gian=null;
  if(best.phi>0&&FOG) gian={ kieu:'phun_suong', phi:best.phi };
  else if(best.phi>0){ const vpad=v*h.A/h.pad.area, [tp,td]=drying(vpad,pot);
    if(best.phi>=0.999) gian={ kieu:'gian_lien_tuc', phi:1, nghi_toi_da_phut:Math.round(tp) };
    else { let lo=tp,hi=td; for(let k=0;k<50;k++){ const x=(lo+hi)/2; if(phiAvg(1,x,tp,td)>best.phi) lo=x; else hi=x; }
      const sw=(1-phiEnd(lo,tp,td))*eta15(vpad)*pot; gian={ kieu:'gian_hen_gio', phi:best.phi, chay_phut:1, nghi_phut:Math.round(lo), dao_dong_c:Math.round(sw*10)/10 };
      { const w=tun(v,1); Object.assign(gian, nguongBom({ Tf:best.Tf, sw, TfUot:w.Tf, TfKho:tun(v,0).Tf, amMax:best.am85?90:85, TpUot:w.Tp, TpMin:w.gin<-2?tpToiThieu(d,To,RHo,v):null })); }
      if(best.am85){ gian.am_85_90=true; out.ghi_chu.push('gian_hen_gio_am_cao'); }
      if(lo>30) gian.bat_khi_kho=true;                                 // giàn khô chậm (ẩm cao): bật 1 phút khi mặt giàn đã khô
      if(sw>2) out.ghi_chu.push(d<10?'dao_dong_gian_ga_con_lap_phun_suong':'dao_dong_khi_vao'); } }
  // D3 (anh duyệt 25/12, 14.108): Cobb 2021 xếp "chạy bơm khi ẩm ngoài > 75%" vào lỗi thường gặp — chỉ cảnh báo, không chặn
  // (hè miền Bắc ~½ số giờ ≥ 28°C có ẩm ngoài > 75%; chặn cứng làm gà nóng thêm 0,2–0,3°C trung bình, 14.108)
  if(best.phi>0&&!FOG&&RHo>75) out.ghi_chu.push('gian_am_ngoai_75');
  const cham=best.gfan>UP;
  Object.assign(out,{ che_do: best.phi>0?(FOG?'tunnel_phun_suong':'tunnel_gian'):'tunnel', vuot_gio_cobb:v>cobbWind(d)+1e-6, Q, quat:fansCont(h,Q,false), Q_thuc:fansQ(h,fansCont(h,Q,false),false), gio:v, gian, suoi_kw:0,
    khi:{ dau_gian:best.Tp, giua:best.Ti, rh_giua:best.Ri, dau_quat:best.Tf, rh_dau_quat:best.Rf },
    dau_cuoi:{ dau:best.gin, cuoi:best.gfan }, muc_tieu:target(d,best.Ri), cam_nhan:feel(best.Ti,v,d), lech:best.gap, lech_dau_quat:best.gfan, vi_tri:'dau_quat', cua:null, cham_tran:cham });
  if(best.Ri>b.RHm+5&&d>7) out.ghi_chu.push(best.phi>0?'am_cao_do_lam_mat':'am_cao_do_thoi_tiet');
  if(d<=7) out.ghi_chu.push('ga_con_chay_tunnel_quay_um');
  noteFans(out,Q,out.Q_thuc);
  if(cham && d>=14) out.ghi_chu.push('quan_ly_dan_khi_nong');
  out.muc=level(best.gfan,d,cham); return out;
}

/* ---------- Giàn: mô hình khô (UGA, quy ước co giãn) ---------- */
/* D1 (anh duyệt 25/12, 14.108; sửa sau soát 14.109 v1): Cobb 2021 "không chạy bơm giàn theo đồng hồ chu kỳ" → bộ điều khiển bật / tắt bơm
   theo nhiệt khí đầu quạt, kèm chặn theo ẩm (Cobb: ẩm chuồng không quá 85%; luật 7 sửa: 90% khi được phép) và đầu giàn (luật 6).
   - Tắt: khí đầu quạt ≤ nhiệt lúc giàn ướt hẳn + 0,5°C (quy ước = sai số nhiệt kế ±0,5°C, để ngưỡng luôn tới được),
     HOẶC ẩm chuồng ≥ amMax, HOẶC (khi giàn ướt hẳn làm đầu giàn lạnh quá MT−2) khí đầu giàn ≤ TpMin.
   - Bật: khí đầu quạt ≥ nhiệt trung bình mô hình + nửa dao động, cách ngưỡng tắt ≥ 1°C, dưới nhiệt lúc giàn khô.
   φ của mô hình giữ nguyên để tính dự báo; ẩm / đầu giàn thường là chỗ thật sự giới hạn φ nên do điều kiện tắt theo ẩm / đầu giàn giữ.
   o = { Tf, sw, TfUot, TfKho, amMax, TpUot, TpMin }. Trả { bat_khi_c, tat_khi_c, tat_khi_am, tat_dau_gian_c? } hoặc null. */
function nguongBom(o){ o=o||{}; const { Tf, sw, TfUot, TfKho }=o; if(![Tf,TfUot,TfKho].every(isFinite)||!(TfKho>TfUot)) return null;
  const tat=Math.ceil((TfUot+0.5)*10-1e-9)/10, bat=Math.min(TfKho-0.1,Math.max(Tf+Math.max(isFinite(sw)?sw:0,1)/2,tat+1));
  if(!(bat-tat>=0.5-1e-9)) return null;
  const out={ bat_khi_c:Math.round(bat*10)/10, tat_khi_c:tat, tat_khi_am:o.amMax===90?90:85 };
  if(isFinite(o.TpMin)&&isFinite(o.TpUot)&&o.TpMin>o.TpUot+0.05) out.tat_dau_gian_c=Math.round(o.TpMin*10)/10;
  return out; }
/* Nhiệt khí sau giàn (đầu giàn) thấp nhất còn giữ cảm nhận đầu giàn ≥ MT − 2 (luật 6) ở gió v; null khi khí ngoài đã lạnh quá */
function tpToiThieu(d,To,RHo,v){ const g=Tp=>feel(Tp,v,d)-target(d,Math.min(100,rhOfCooled(To,RHo,Tp))); if(g(To)<-2) return null;
  let lo=wetbulb(To,RHo), hi=To; if(g(lo)>=-2) return lo; for(let k=0;k<40;k++){ const m=(lo+hi)/2; if(g(m)>=-2) hi=m; else lo=m; } return hi; }
const POT_REF=potential(35,50);
function drying(vpad,pot){ const k=clamp((1.6*POT_REF)/Math.max(0.05,vpad*Math.max(pot,0.5)),0.5,4); return [10*k,30*k]; }
function phiAvg(ton,toff,tp,td){ let I; if(toff<=tp) I=toff; else if(toff<=td){ const x=toff-tp; I=tp+x-x*x/(2*(td-tp)); } else I=tp+(td-tp)/2; return (ton+I)/(ton+toff); }
const phiEnd=(toff,tp,td)=>toff<=tp?1:Math.max(0,1-(toff-tp)/(td-tp));

/* ---------- Quạt & cửa vách ---------- */
// Hẹn giờ thông gió tối thiểu — luật 8 sửa (anh chốt 21/12, hồ sơ 14.84): bật cố định; D5 (anh duyệt 25/12, 14.108): 45 s theo Cobb 2021 (ngày 1: 45–60 s) và Fancom (bật tối thiểu 45 s),
// nghỉ theo nhu cầu, chu kỳ 5–10 phút (UKY: 5 phút tốt hơn 10 phút; ≥ 5 phút để giới hạn số lần khởi động). Bật làm tròn lên tới giây, nghỉ làm tròn xuống 5 s (về phía đủ gió).
// Có biến tần: quạt hẹn giờ chạy ở f_min cửa vách (luật 9), lưu lượng theo Hz như lượt kiểm (× 0,94 dưới 50 Hz).
// Trả { T1, T2, hz, Q (gió thực trung bình), du } hoặc null khi nhu cầu ≥ 1 quạt (chạy liên tục).
const ON_MIN=45, CY_MIN=300, CY_MAX=600;
function henGio(h,Q){ const hz=h.fans.vfd?Math.min(50,Math.ceil(h.fmin-1e-9)):50, qf=fanVach(h,hz), fr=Q/qf;
  if(!(fr<1)) return null;
  let c=Math.min(CY_MAX,Math.max(CY_MIN,ON_MIN/Math.max(fr,1e-9)));
  let T1=Math.ceil(Math.max(ON_MIN,fr*c)-1e-9), T2=Math.floor((c-T1)/5)*5;
  if(T1+T2<CY_MIN) T2=CY_MIN-T1;                                            // kẹp 5 phút: bật giữ tới giây (làm tròn nghỉ 5 s sẽ làm gió nhảy ~10%)
  if(T2<ON_MIN) return null;                                               // nghỉ < 45 s → coi như chạy liên tục
  const Qe=qf*T1/(T1+T2); return { T1, T2, hz, Q:Qe, thua:Qe>Q*1.05 }; }
function fansCont(h,Q,vach){ const fmin=vach?Math.min(50,Math.ceil(h.fmin-1e-9)):30, NF=h.fans.n;
  // số quạt tương đương (liên tục) chạy 50 Hz cấp đúng Q — tunnel tính áp theo số quạt (A4), cửa vách theo áp ném gió (A1)
  let nf; if(vach) nf=Q/h.qv; else { let lo=0, hi=NF; if(tunQ(h,NF,50)<Q) nf=Q/(tunQ(h,NF,50)/NF); else { for(let i=0;i<40;i++){ const x=(lo+hi)/2; if(tunQ(h,x,50)>=Q) hi=x; else lo=x; } nf=hi; } }
  let N=Math.min(NF,Math.max(1,Math.ceil(nf-1e-9))); const hzN=k=>hzFor(h,Q,k,vach); while(N>1&&hzN(N)<fmin) N--;
  return { kieu:'lien_tuc', nhu_cau:nf, bien_tan:{ so_quat:N, hz:Math.round(Math.min(50,Math.max(hzN(N),fmin))) }, khong_bien_tan:{ so_quat:Math.min(NF,Math.max(1,Math.round(nf))) } }; }
// Lưu lượng thực mà cách chạy liên tục khuyến cáo cấp (theo chuồng có/không biến tần). Chênh với nhu cầu > 10% là do làm tròn số quạt
// / kẹp Hz tối thiểu (lỗi 2–3 ở hồ sơ 14.82, chờ anh chọn cách xử lý) → ghi chú để không báo "đạt" mà người dùng không biết.
function fansQ(h,fc,vach){ const N=h.fans.vfd?fc.bien_tan.so_quat:fc.khong_bien_tan.so_quat, z=h.fans.vfd?fc.bien_tan.hz:50;
  return vach?N*fanVach(h,z):tunQ(h,N,z); }
function noteFans(out,Q,Qd){ if(Qd<Q*0.9) out.ghi_chu.push('so_quat_nguyen_thieu_gio'); else if(Qd>Q*1.1) out.ghi_chu.push('so_quat_nguyen_thua_gio'); }
function inlets(h,Q){ const At=Q/(13717*Math.sqrt(h.Pthrow/24.9)), Ain=At-h.leak;
  if(Ain<=0) return { canh_bao:'chuong_qua_ho' };
  const ntot=h.inlets.n??h.inletDesignN, Ad=h.inletDoorA, mo=h.inlets.maxOpen, fMin=Math.min(1,0.04/mo);   // khe tối thiểu 4 cm (Cobb) quy theo % hành trình tời
  if(ntot===0) return { so_cua_mo:0, tong_cua:0, chot_dong:0, khe_cm:null, pct_qua_cua:0, ap_pa:Math.round(h.Pthrow*10)/10, canh_bao:'khong_co_cua', gia_dinh_so_cua:false };
  let n=Math.min(ntot,Math.max(1,Math.floor(Ain/(Ad*fMin)))); const frac=Ain/(n*Ad);
  return { so_cua_mo:n, tong_cua:ntot, chot_dong:ntot-n, khe_cm:Math.round(frac*mo*1000)/10, pct_mo:Math.round(100*Math.min(frac,9.99)), pct_qua_cua:Math.round(100*Ain/At), ap_pa:Math.round(h.Pthrow*10)/10,
    canh_bao: frac>1+1e-9?'thieu_cua':(Ain/At<0.5?'duoi_50pct_qua_cua':null), gia_dinh_so_cua:h.inlets.n==null }; }


/* ---------- Mô phỏng đúng trạng thái đang chạy (để so số đo – dự báo) ---------- */
function simulate(hp,d,To,RHo,st){ const h=hp.A?hp:house(hp), b=bird(d), NB=h.N, m=b.m, F=b.F;
  const H=heSoAm(h,d)*(F*1.8-0.3*F+1+0.12*F)/24, Qb=NB*qsBird(m,cobbT(d,60)), ahO=AH(To,RHo);
  const hz=st.hz||50, n=st.so_quat||0, frac=st.mode==='tunnel'?1:((st.T1&&st.T2)?st.T1/(st.T1+st.T2):1);
  if(st.mode==='tunnel'){ const Q=Math.max(1,tunQ(h,n,hz)), v=Q/(h.A*3600); let Tp=To, ahp=ahO;
    if(st.gian||st.phun){ const pot=potential(To,RHo); Tp=To-(st.phun?h.fog.phiMax:eta15(Q/3600/h.pad.area)*clamp(st.gian_phi??1,0,1))*pot; ahp=AH(Tp,rhOfCooled(To,RHo,Tp)); }   // gian_phi: giàn hẹn giờ (14.102)
    const Ti=Tp+0.5*Qb/(CP*Q), Tf=Tp+Qb/(CP*Q);
    return { mode:'tunnel', Q, gio:v, dau_gian:Tp, t:Ti, rh:Math.min(100,RHof(Ti,ahp+0.5*H*NB/Q)), dau_quat:Tf, rh_dau_quat:Math.min(100,RHof(Tf,ahp+H*NB/Q)) }; }
  const Q=Math.max(1,n*fanVach(h,hz)*frac);
  if(st.suoi) return { mode:st.mode, Q, gio:0, t:null, rh:null, suoi:true };   // đang sưởi: nhiệt do máy giữ → chỉ so ẩm theo nhiệt đo
  const Ti=To+Qb/(CP*Q+h.U*h.Aenv); return { mode:st.mode, Q, gio:0, t:Ti, rh:Math.min(100,RHof(Ti,ahO+H*NB/Q)) }; }
/* Giàn hẹn giờ theo φ (14.102): tunnel Q m³/h, giàn chạy trung bình φ (0…1) — cùng công thức tun() của recommend.
   Trả khí đầu giàn / giữa / đầu quạt, lệch theo mục tiêu, φ nhỏ nhất làm được (bật 1 phút, nghỉ tới khi giàn khô hẳn) và lịch bật/nghỉ. */
function gianTheoPhi(hp,d,To,RHo,Q,phi){ const h=hp.A?hp:house(hp), b=bird(d), NB=h.N, H=heSoAm(h,d)*(b.F*1.8-0.3*b.F+1+0.12*b.F)/24, Qb=NB*qsBird(b.m,cobbT(d,60)), ahO=AH(To,RHo);
  Q=Math.max(1,Q); const v=Q/(h.A*3600), pot=potential(To,RHo), vpad=Q/3600/Math.max(1e-9,h.pad.area), [tp,td]=drying(vpad,pot), pmin=phiAvg(1,td,tp,td);
  let Tp=To, ahp=ahO; if(phi>0){ Tp=To-phi*eta15(vpad)*pot; ahp=AH(Tp,rhOfCooled(To,RHo,Tp)); }
  const Rp=Math.min(100,RHof(Tp,ahp)), Tf=Tp+Qb/(CP*Q), Rf=Math.min(100,RHof(Tf,ahp+H*NB/Q)), Ti=Tp+0.5*Qb/(CP*Q), Ri=Math.min(100,RHof(Ti,ahp+0.5*H*NB/Q));
  let lich=null;
  if(phi>=0.999) lich={ kieu:'gian_lien_tuc', phi:1, nghi_toi_da_phut:Math.round(tp) };
  else if(phi>0){ let lo=tp,hi=td; for(let k=0;k<50;k++){ const x=(lo+hi)/2; if(phiAvg(1,x,tp,td)>phi) lo=x; else hi=x; }
    const sw=(1-phiEnd(lo,tp,td))*eta15(vpad)*pot, dQ=Qb/(CP*Q);
    lich={ kieu:'gian_hen_gio', phi, chay_phut:1, nghi_phut:Math.round(lo), dao_dong_c:Math.round(sw*10)/10 }; if(lo>30) lich.bat_khi_kho=true;
    const TpU=To-eta15(vpad)*pot, RpU=Math.min(100,RHof(TpU,AH(TpU,rhOfCooled(To,RHo,TpU)))), ginU=feel(TpU,v,d)-target(d,RpU);
    Object.assign(lich, nguongBom({ Tf, sw, TfUot:TpU+dQ, TfKho:To+dQ, amMax:85, TpUot:TpU, TpMin:ginU<-2?tpToiThieu(d,To,RHo,v):null })); }
  return { v, Tp, Ti, Ri, Tf, Rf, gin:feel(Tp,v,d)-target(d,Rp), gap:feel(Ti,v,d)-target(d,Ri), gfan:feel(Tf,v,d)-target(d,Rf), phi_min:pmin, lich }; }
/* φ trung bình khi trại bơm bật / tắt theo nhiệt (D1, soát 14.109 v3): bộ điều nhiệt làm mát vừa đủ đưa đầu quạt về vùng trên,
   nhưng bị chặn bởi ẩm chuồng 85% và đầu giàn ≥ MT − 2 (điều kiện tắt). φ = min(φ cần theo nhiệt, φ lớn nhất còn giữ ẩm / đầu giàn),
   không dưới φ nhỏ nhất của mô hình khô (bật ngắn nhất); lưới 0,05. Quy ước: giả định bộ điều khiển đặt đúng ngưỡng khuyến cáo. */
function phiTheoNhiet(hp,d,To,RHo,Q){ const h=hp.A?hp:house(hp), up=upperBand(d), r0=gianTheoPhi(h,d,To,RHo,Q,0), pm=r0.phi_min;
  if(r0.gfan<=up) return pm; let can=1, gioi=pm;
  for(let k=Math.ceil(pm*20-1e-9);k<=20;k++){ const phi=Math.max(pm,k/20), r=gianTheoPhi(h,d,To,RHo,Q,phi);
    if(Math.max(r.Ri,r.Rf)<=85&&r.gin>=-2) gioi=phi; if(can===1&&r.gfan<=up) can=phi; }
  return Math.max(pm,Math.min(can,gioi)); }
/* φ trung bình của giàn hẹn giờ bật 1 phút / nghỉ nghi_phut (cùng mô hình khô của recommend) — để mô phỏng trạng thái giàn hẹn giờ (14.102) */
function phiTuNghi(hp,Q,To,RHo,nghi){ const h=hp.A?hp:house(hp); if(!(nghi>0)) return 1; const [tp,td]=drying(Math.max(1,Q)/3600/Math.max(1e-9,h.pad.area),potential(To,RHo)); return phiAvg(1,nghi,tp,td); }
function rhAtMeasuredT(hp,d,To,RHo,Q,Tm){ const h=hp.A?hp:house(hp), b=bird(d), H=heSoAm(h,d)*(b.F*1.8-0.3*b.F+1+0.12*b.F)/24; return Math.min(100,RHof(Tm,AH(To,RHo)+H*h.N/Q)); }

/* Phân loại giới hạn khi nóng (anh duyệt 25/12, 14.108: tách giới hạn khỏi 🔴 vận hành). Dùng khi thiết bị đang chạy tối đa.
   kh = phần vượt vùng trên do khí hậu (gioiHan.kh), ch = phần thêm do chuồng / thiết bị theo hồ sơ (gioiHan.chuong; null khi thiếu thông số).
   Trả 'khi_hau' | 'chuong' (phần lớn hơn) hoặc null khi không vượt, hoặc khi kh + ch giải thích chưa tới phần vượt − 1,5°C
   (còn phần lệch thực tế lớn → kiểm thiết bị, quy ước trùng ngưỡng chẩn đoán). kh/ch truyền vào để lượt kiểm dùng đúng phần đã tính. */
function phanLoaiGioiHan(vuot,kh,ch){ if(!(vuot>0)||!isFinite(kh)) return null; const c=isFinite(ch)?Math.max(0,ch):0, k=Math.max(0,kh);
  if(k+c<vuot-1.5) return null; return k>=c?'khi_hau':'chuong'; }

/* ---------- Ghép số đo – mô hình (14.66–14.70) ---------- */
function diagnose(pred, meas, ctx){ ctx=ctx||{}; const tol = ctx.nguonNgoai==='kestrel'?{t:1,rh:6}:{t:2,rh:10};
  const pT = pred.che_do.startsWith('tunnel') ? pred.khi.giua : pred.khi.t, pR = pred.che_do.startsWith('tunnel') ? pred.khi.rh_giua : pred.khi.rh;
  const dT=meas.t-pT, dR=meas.rh-pR, out={ chenh:{t:dT,rh:dR}, khop:Math.abs(dT)<=tol.t&&Math.abs(dR)<=tol.rh, goi_y:[] };
  if(Math.abs(dT)>4||Math.abs(dR)>20){ out.goi_y.push('kiem_lai_trang_thai_hoac_so_do'); return out; }
  if(pred.che_do.startsWith('tunnel')){
    if(meas.gio_mat_cat!=null && meas.gio_mat_cat<0.85*pred.gio) out.goi_y.push('quat_yeu_ap_cao_gian_ban');
    if(meas.dau_gian!=null && pred.gian){ const Tw=wetbulb(pred.ngoai.t,pred.ngoai.rh), dep=pred.ngoai.t-Tw;
      if(dep>=6){ const eta=(pred.ngoai.t-meas.dau_gian)/dep; out.eta_gian=eta; if(eta<0.65) out.goi_y.push('gian_kem'); else if(eta<0.7) out.goi_y.push('nghi_gian_kem_do_lai_ngay_kho'); } }
    if(meas.dau_quat!=null && meas.dau_quat-pred.khi.dau_quat>1.5 && !out.goi_y.length) out.goi_y.push('nhiet_them_mai_khoi_ga');
  } else {
    if(dT<-1.5 && pred.suoi_kw>0) out.goi_y.push('suoi_thieu_gio_lua_chuong_ho');
    if(dR>10) out.goi_y.push('nen_uot_ro_nuoc_hoac_thong_gio_thuc_thap');
    if(dR<-10) out.goi_y.push('thong_gio_thuc_cao_ro_khi');
  }
  out.bu_nhiet_w = dT*CP*(pred.Q||0);          // bù theo nhiệt thừa (W), áp cho Q mới trong 0,5–2× Q đang chạy
  return out; }
function levelFromMeasure(d,meas){ const v=meas.gio_tai_ga!=null&&meas.gio_tai_ga>=0.6?meas.gio_tai_ga:(meas.gio_tinh||0);
  const lech=feel(meas.t,v,d)-target(d,meas.rh); return level(lech,d,false); }

/* ---------- Đánh giá theo dữ liệu cảm biến (tình huống 1 — HOP-DONG-LOI.md; anh chốt 24/12) ----------
   Thuần: giờ (ms) do bên gọi truyền vào; không đọc giờ máy, không gọi mạng, không lưu. Lõi trả MÃ, không trả câu. */
// Dải hợp lệ số cảm biến (quy ước 24/12 — chỉnh khi có thông số YF500)
const CB_DAI={ T:[-10,55], RH:[1,100], co2:[300,10000], nh3:[0,100] };
// Kéo dài trước khi báo (quy ước 24/12): 🟠 30 phút, 🔴 10 phút; báo ngay CO₂ ≥ 3.500, NH₃ ≥ 20 (thang khí chốt 22/11)
const KEO_DAI={ can_chu_y:30*60e3, khan:10*60e3 };
const MUC=['trong_muc_tieu','theo_doi','can_chu_y','khan'], hang=m=>MUC.indexOf(m);
// Đuôi bản ghi (mọi trường của nhóm trong / ngoài) giống hệt suốt ≥ 30 phút, đếm nối qua cửa sổ → nghi cảm biến / cổng đứng (quy ước 24/12)
const DUNG_YEN_MS=30*60e3;
const hopLe=(v,k)=>typeof v==='number'&&isFinite(v)&&v>=CB_DAI[k][0]&&v<=CB_DAI[k][1];
function mucCO2(v){ return v>=3500?'khan':v>=3000?'can_chu_y':v>=2500?'theo_doi':'trong_muc_tieu'; }
function mucNH3(v){ return v>=20?'khan':v>=10?'can_chu_y':'trong_muc_tieu'; }
function mucAm(v,d){ const m=bird(d).RHm; return d<=7?'trong_muc_tieu':v>m+10?'can_chu_y':v>m+5?'theo_doi':'trong_muc_tieu'; }
function nguongNhiet(phia,lech,d){ const up=upperBand(d); return phia==='lanh'?(lech<-3?-3:-1):(lech>up+3?up+3:lech>up+1?up+1:up); }
function ttHopLe(h,tt){ return !!tt&&['toi_thieu','chuyen_tiep','tunnel'].includes(tt.mode)&&Number.isInteger(tt.so_quat)&&tt.so_quat>=0&&tt.so_quat<=h.fans.n&&(tt.hz==null||(tt.hz>0&&tt.hz<=60)); }
// gió tầm gà theo trạng thái: tunnel = lưu lượng / mặt cắt; tối thiểu / chuyển tiếp = 0 (cùng quy ước simulate); k = hệ số gió tầm gà (hiệu chuẩn Kestrel)
function gioTheoTT(h,tt,k){ return tt.mode==='tunnel'?k*tunQ(h,tt.so_quat,tt.hz||50)/(h.A*3600):0; }
function ngoaiTuThoiTiet(ds,t){ if(!Array.isArray(ds)) return null; const p=ds.filter(x=>x&&isFinite(x.t)&&hopLe(x.T,'T')&&hopLe(x.RH,'RH')).sort((a,b)=>a.t-b.t);
  const lim=2*3600e3; let a=null,b=null; for(const x of p){ if(x.t<=t) a=x; if(x.t>=t&&!b) b=x; }
  if(a&&b&&b.t-a.t<=lim){ const f=b.t===a.t?0:(t-a.t)/(b.t-a.t); return { T:a.T+(b.T-a.T)*f, RH:a.RH+(b.RH-a.RH)*f }; }
  const n=a&&t-a.t<=lim/2?a:b&&b.t-t<=lim/2?b:null; return n?{ T:n.T, RH:n.RH }:null; }

// Một chuỗi phát hiện (ma) qua các đoạn mẫu {t, tu, toi, muc, ...}; đứt khi tụt dưới 👁 hoặc hai mẫu tính được cách nhau > maxGap.
// Mẫu "chưa tính" (chua) không làm đứt chuỗi, không cộng thời gian kéo dài. Thời gian ≥ 🟠 / ≥ 🔴 cộng dồn liên tục (tụt mức thì về 0).
// Nối tiếp từ cửa sổ trước qua noi_tiep[ma]; đoạn ước tính phủ cả khung nên đo khoảng cách từ cuối khung (t_het).
// bao_luc = lần đầu đủ điều kiện báo; bao_luc_khan = lần đầu đủ điều kiện 🔴.
function chuoiPhatHien(ma, doan, maxGap, toi, truoc, uoc){
  const c0=truoc&&truoc[ma], ra=[]; let r=null, carry=c0&&(!!c0.uoc_tinh===!!uoc)&&isFinite(c0.t_cuoi)&&isFinite(c0.gcc)&&isFinite(c0.gkh)?c0:null;
  const dong=dang=>{ ra.push({ ma, muc:r.muc, muc_cuoi:r.muc_cuoi, tu_gio:r.tu, toi_gio:r.cuoi, keo_dai_phut:Math.round((r.cuoi-r.tu)/6e4), so_do:r.dinh, nguong:r.nguong,
    bao:r.bao_luc!=null, bao_luc:r.bao_luc, bao_luc_khan:r.bao_luc_khan, dang_dien_ra:dang, uoc_tinh:!!uoc }); };
  for(const s of doan){
    if(s.chua) continue;
    const on=!!s.muc&&hang(s.muc)>=1;
    if(r&&(!on||s.t-r.t_cuoi>maxGap)){ dong(false); r=null; }
    if(!on){ carry=null; continue; }
    if(!r){ r=carry&&s.t>=carry.t_cuoi&&s.t-carry.t_cuoi<=maxGap?Object.assign({},carry):{ tu:s.tu, muc:'trong_muc_tieu', dinh:null, gcc:0, gkh:0, bao_luc:null, bao_luc_khan:null, nguong:null }; carry=null; }
    if(hang(s.muc)>hang(r.muc)) r.muc=s.muc;
    r.muc_cuoi=s.muc;
    if(r.dinh==null||s.cuc(s.so_do,r.dinh)) r.dinh=s.so_do;
    r.nguong=s.nguongOf(r.dinh);
    const ms=s.toi-s.tu; let bc=null, bk=null;
    if(hang(s.muc)>=2){ if(r.gcc<KEO_DAI.can_chu_y&&r.gcc+ms>=KEO_DAI.can_chu_y) bc=s.tu+(KEO_DAI.can_chu_y-r.gcc); r.gcc+=ms; } else r.gcc=0;
    if(hang(s.muc)>=3){ if(r.gkh<KEO_DAI.khan&&r.gkh+ms>=KEO_DAI.khan) bk=s.tu+(KEO_DAI.khan-r.gkh); r.gkh+=ms; } else r.gkh=0;
    if(s.ngay) bk=bk==null?s.tu:Math.min(bk,s.tu);
    if(r.bao_luc_khan==null&&bk!=null) r.bao_luc_khan=bk;
    const b1=[bc,bk].filter(x=>x!=null); if(r.bao_luc==null&&b1.length) r.bao_luc=Math.min(...b1);
    r.cuoi=s.toi; r.t_cuoi=s.t_het??s.t;
  }
  let tiep=null;
  if(r){ const dang=toi-r.t_cuoi<=maxGap; dong(dang); if(dang) tiep=Object.assign({},r,{ uoc_tinh:!!uoc }); }
  return { ra, tiep }; }

function danhGiaCamBien(hp,d,mau,opt){ opt=opt||{};
  const out={ phien_ban:VERSION, tuoi:null, tu_gio:null, toi_gio:null, uoc_tinh:false, du_so:false, ly_do:[], chat_luong:[], khi:null, ngoai:null,
    nhiet:null, phut:null, phat_hien:[], khuyen_cao:null, goi_y:[], noi_tiep:{} };
  const ly=c=>{ if(!out.ly_do.includes(c)) out.ly_do.push(c); };
  if(!(typeof d==='number'&&isFinite(d)&&d>=1)){ ly('thieu_tuoi'); return out; }
  const h=hp&&hp.A?hp:house(hp), b=bird(d), UP=upperBand(b.d), k=opt.k>0?opt.k:1; out.tuoi=b.d;
  const lc=opt.lech_cam_bien||{}, dT=isFinite(lc.T)?lc.T:0, dR=isFinite(lc.RH)?lc.RH:0;
  // bản sao mẫu (không ghi vào dữ liệu bên gọi), trong khung [tu, toi)
  let S=(Array.isArray(mau)?mau:[]).filter(s=>s&&typeof s.t==='number'&&isFinite(s.t)).map(s=>({ t:s.t, trong:s.trong||null, ngoai:s.ngoai||null, tt:s.tt }));
  S.sort((a,b2)=>a.t-b2.t);
  if(isFinite(opt.tu)) S=S.filter(s=>s.t>=opt.tu); if(isFinite(opt.toi)) S=S.filter(s=>s.t<opt.toi);
  const truoc=opt.noi_tiep||{}, buocCu=truoc._buoc||{};
  // chu kỳ từng chuỗi số: opt.chu_ky_s → trung vị khoảng cách của chính chuỗi đó → chu kỳ cửa sổ trước → 300 s (bản ghi tách trường không làm chu kỳ ngắn lại)
  // (≥ 2 khoảng mới tin trung vị — lấy trung vị dưới; có chu kỳ cửa sổ trước thì không vượt nó; 1 khoảng → không quá 300 s; mất số dài không làm chu kỳ dài ra)
  const buocOf=(ts,key)=>{ if(opt.chu_ky_s>0) return opt.chu_ky_s*1000; const sp=[]; for(let i=1;i<ts.length;i++) if(ts[i]>ts[i-1]) sp.push(ts[i]-ts[i-1]);
    sp.sort((a,b2)=>a-b2); const cu=isFinite(buocCu[key])&&buocCu[key]>0?buocCu[key]:null;
    const m=sp.length>=2?sp[Math.floor((sp.length-1)/2)]:sp.length===1?Math.min(sp[0],300e3):null;
    return m!=null?(cu?Math.min(m,cu):m):cu||300e3; };
  const gapOf=st=>Math.max(3*st,15*60e3), buoc={};
  const tsT=S.filter(s=>s.trong&&s.trong.T!=null).map(s=>s.t), stepT=buocOf(tsT.length?tsT:S.map(s=>s.t),'trong.T');
  const tu=isFinite(opt.tu)?opt.tu:S.length?S[0].t:null, toi=isFinite(opt.toi)?opt.toi:S.length?S[S.length-1].t+stepT:null;
  out.tu_gio=tu; out.toi_gio=toi;
  if(tu==null||toi==null||!(toi>tu)){ ly('thieu_khung_gio'); return out; }
  // cảm biến / cổng đứng: đuôi các bản ghi CÙNG BỘ TRƯỜNG giống hệt kéo dài ≥ 30 phút, đếm nối qua cửa sổ (noi_tiep._dy) → bỏ đúng đoạn đứng
  const dung=new Set(), dy={}, FS=['T','RH','co2','nh3'], ksOf=(s,g)=>g+':'+FS.filter(f=>s[g][f]!=null).join(',');
  for(const g of ['trong','ngoai']){ const R0=S.filter(s=>s[g]&&typeof s[g]==='object');
    const nhom=new Map(); for(const s of R0){ const ks=ksOf(s,g); if(!nhom.has(ks)) nhom.set(ks,[]); nhom.get(ks).push(s); }
    for(const [ks,R] of nhom){ if(ks.endsWith(':')) continue;
      const sig=s=>JSON.stringify(FS.map(f=>s[g][f]??null)), last=sig(R[R.length-1]), mg=gapOf(buocOf(R.map(s=>s.t),'_dy'));
      let j=R.length-1; while(j>0&&sig(R[j-1])===last&&R[j].t-R[j-1].t<=mg) j--;
      const c=truoc._dy&&truoc._dy[ks]; let t0=R[j].t;
      if(j===0&&c&&c.sig===last&&R[0].t>=c.cuoi&&R[0].t-c.cuoi<=mg) t0=c.tu;
      dy[ks]={ sig:last, tu:t0, cuoi:R[R.length-1].t };
      // bộ trường chỉ có NH₃ đứng ở 0: cảm biến khí ở mức sàn là số thật, không coi là đứng
      const sanKhi=ks===g+':nh3'&&R[R.length-1][g].nh3===0;
      if(!sanKhi&&R[R.length-1].t-t0>=DUNG_YEN_MS&&(R.length-j>=2||t0<R[j].t)){ for(const s of R.slice(j)) dung.add(ks+'@'+s.t); out.chat_luong.push({ truong:ks, ly_do:'dung_yen', so_mau:R.length-j }); } } }
  out.noi_tiep._dy=dy;
  // chuỗi số hợp lệ từng trường (đã trừ lệch cảm biến; ẩm kẹp ≤ 100 sau khi trừ)
  const TR={ 'trong.T':['trong','T','T',dT], 'trong.RH':['trong','RH','RH',dR], 'trong.co2':['trong','co2','co2',0], 'trong.nh3':['trong','nh3','nh3',0], 'ngoai.T':['ngoai','T','T',0], 'ngoai.RH':['ngoai','RH','RH',0] };
  const ser={};
  for(const key in TR){ const [g,f,kd,off]=TR[key]; let nd=0; const a=[];
    for(const s of S){ const v=s[g]&&s[g][f]; if(v==null||dung.has(ksOf(s,g)+'@'+s.t)) continue;
      let x=v-off; if(f==='RH'&&hopLe(v,'RH')&&x>100) x=100;
      if(hopLe(x,kd)) a.push({ t:s.t, v:x }); else nd++; }
    buoc[key]=buocOf(a.map(x=>x.t),key);
    if(nd) out.chat_luong.push({ truong:key, ly_do:'ngoai_dai', so_mau:nd });
    a.cu=a.length>0&&a[a.length-1].t<toi-gapOf(buoc[key]);
    if(a.cu) out.chat_luong.push({ truong:key, ly_do:'so_cu', so_mau:a.length });
    ser[key]=a; }
  out.noi_tiep._buoc=buoc;
  // đoạn đại diện mỗi mẫu: tới mẫu sau nếu cách ≤ maxGap của chuỗi, còn không thì 1 chu kỳ; không vượt khung
  const doanOf=key=>{ const a=ser[key], st=buoc[key], mg=gapOf(st); return a.map((x,i)=>Object.assign({},x,{ tu:x.t, toi:Math.min(i+1<a.length&&a[i+1].t-x.t<=mg?a[i+1].t:x.t+st,toi) })); };
  // số gần nhất ≤ t trong maxGap của chuỗi đó (ẩm, trạng thái thiết bị giữ tới số sau), kể cả số cuối của cửa sổ trước (noi_tiep._rh / _tt)
  const truocDo=(a,t,mg,cu)=>{ let r=cu&&isFinite(cu.t)&&cu.t<=t?cu:null; for(const x of a){ if(x.t<=t) r=x; else break; } return r&&t-r.t<=mg?r:null; };
  const st=a=>a.length?{ tb:a.reduce((x,y)=>x+y.v,0)/a.length, min:Math.min(...a.map(x=>x.v)), max:Math.max(...a.map(x=>x.v)) }:null;
  out.khi={ T:st(ser['trong.T']), RH:st(ser['trong.RH']), co2:st(ser['trong.co2']), nh3:st(ser['trong.nh3']) };
  // ngoài trời: cảm biến (trung bình) → dự phòng thời tiết theo giờ ở giữa khung
  // (cảm biến ngoài đã cũ mà có thời tiết theo giờ → dùng thời tiết)
  const wx=ngoaiTuThoiTiet(opt.thoi_tiet,(tu+toi)/2), cbNg=ser['ngoai.T'].length&&ser['ngoai.RH'].length, cuNg=ser['ngoai.T'].cu||ser['ngoai.RH'].cu;
  let ng=null; if(cbNg&&!(cuNg&&wx)) ng={ T:st(ser['ngoai.T']).tb, RH:st(ser['ngoai.RH']).tb, nguon:'cam_bien' };
  else if(wx) ng={ T:wx.T, RH:wx.RH, nguon:'thoi_tiet' };
  out.ngoai=ng;
  const rec=ng?recommend(h,b.d,ng.T,ng.RH):null;
  if(rec){ out.khuyen_cao={ che_do:rec.che_do, Q:rec.Q, Q_thuc:rec.Q_thuc, quat:rec.quat, gian:rec.gian, suoi_kw:rec.suoi_kw??0, muc:rec.muc, lech:rec.lech }; out.goi_y=rec.ghi_chu.slice(); }
  else ly('thieu_ngoai_troi');
  const phut={ nhiet:{ trong_muc_tieu:0, lanh:{theo_doi:0,can_chu_y:0,khan:0}, nong:{theo_doi:0,can_chu_y:0,khan:0}, chua_tinh:0 }, co2:{theo_doi:0,can_chu_y:0,khan:0}, nh3:{can_chu_y:0,khan:0}, am:{theo_doi:0,can_chu_y:0}, co_so:0, uoc_tinh:0, thieu:0 };
  const cong=(o,m,ms)=>{ if(o&&m in o) o[m]+=ms/6e4; };
  const lt=(a,b2)=>a<b2, gt=(a,b2)=>a>b2, dsL=[], dsN=[], dsC=[], dsH=[], dsA=[];
  // trạng thái thiết bị theo thời gian (sai → coi như không có từ mẫu đó)
  const ttS=S.filter(s=>s.tt!=null).map(s=>({ t:s.t, v:ttHopLe(h,s.tt)?s.tt:null }));
  if(ttS.some(x=>!x.v)) ly('trang_thai_sai');
  const mgTT=gapOf(buocOf(ttS.map(x=>x.t),'_tt')); buoc._tt=buocOf(ttS.map(x=>x.t),'_tt');
  if(ttS.length){ const x=ttS[ttS.length-1]; out.noi_tiep._tt={ t:x.t, v:x.v?JSON.parse(JSON.stringify(x.v)):null }; } else if(truoc._tt&&toi-truoc._tt.t<=mgTT) out.noi_tiep._tt=truoc._tt;
  const rhA=ser['trong.RH']; if(rhA.length) out.noi_tiep._rh=rhA[rhA.length-1]; else if(truoc._rh&&toi-truoc._rh.t<=gapOf(buoc['trong.RH'])) out.noi_tiep._rh=truoc._rh;
  // gió tối đa của chuồng (đủ quạt 50 Hz); hồ sơ thiếu số quạt / lưu lượng tunnel → không giới hạn (hiệu ứng gió tự kẹp trần 6°C)
  const thieuQuat=h.missing.includes('quat.so_luong')||h.missing.includes('quat.luu_luong_tunnel');
  const vMax=thieuQuat?50:k*tunQ(h,h.fans.n,50)/(h.A*3600), tMin=target(b.d,100), tMax=target(b.d,30);
  // ---- nhiệt theo số đo: cận trên / cận dưới độ lệch khi thiếu trạng thái quạt (gió 0 … gió tối đa) hoặc thiếu ẩm (mục tiêu thấp nhất … cao nhất)
  const dT_=doanOf('trong.T'), lechs=[], mgRH=gapOf(buoc['trong.RH']);
  for(const s of dT_){ const ms=s.toi-s.tu; phut.co_so+=ms/6e4;
    const rh=truocDo(ser['trong.RH'],s.t,mgRH,truoc._rh), tt=truocDo(ttS,s.t,mgTT,truoc._tt), ttv=tt&&tt.v;
    const tg1=rh?target(b.d,rh.v):tMin, tg2=rh?target(b.d,rh.v):tMax;
    // tunnel mà hồ sơ chưa có lưu lượng quạt → gió chưa biết: tính theo cận như thiếu trạng thái (không dùng lưu lượng mặc định như số thật)
    const ttGio=ttv&&!(ttv.mode==='tunnel'&&thieuQuat); if(ttv&&!ttGio) ly('thieu_thong_so_quat');
    const fHi=ttGio?feel(s.v,gioTheoTT(h,ttv,k),b.d):s.v, fLo=ttGio?fHi:feel(s.v,vMax,b.d);
    const hi=fHi-tg1, lo=fLo-tg2; let L=null, lech=null;
    if(hi<-1){ lech=hi; L=level(hi,b.d,false); if(!ttGio) ly('lanh_chua_tru_gio'); if(!rh) ly('thieu_am_trong'); }
    else if(lo>UP){ lech=lo; L=level(lo,b.d,false); if(!ttGio) ly('nong_chua_biet_gio'); if(!rh) ly('thieu_am_trong'); }
    else if(lo>=-1&&hi<=UP){ lech=(hi+lo)/2; L=level(lech,b.d,false); }
    else { if(!ttv) ly('thieu_trang_thai_quat'); if(!rh) ly('thieu_am_trong'); }
    if(L){ lechs.push(lech); if(L.muc==='trong_muc_tieu') phut.nhiet.trong_muc_tieu+=ms/6e4; else cong(phut.nhiet[L.phia],L.muc,ms); }
    else phut.nhiet.chua_tinh+=ms/6e4;
    const mk=ph=>({ t:s.t, tu:s.tu, toi:s.toi, chua:!L, muc:L&&L.phia===ph?L.muc:null, so_do:lech, cuc:ph==='lanh'?lt:gt, nguongOf:x=>nguongNhiet(ph,x,b.d) });
    dsL.push(mk('lanh')); dsN.push(mk('nong')); }
  for(const s of doanOf('trong.RH')){ const m=mucAm(s.v,b.d); if(m!=='trong_muc_tieu') cong(phut.am,m,s.toi-s.tu);
    dsA.push({ t:s.t, tu:s.tu, toi:s.toi, muc:m, so_do:s.v, cuc:gt, nguongOf:x=>b.RHm+(x>b.RHm+10?10:5) }); }
  for(const s of doanOf('trong.co2')){ const m=mucCO2(s.v); if(m!=='trong_muc_tieu') cong(phut.co2,m,s.toi-s.tu);
    dsC.push({ t:s.t, tu:s.tu, toi:s.toi, muc:m, so_do:s.v, cuc:gt, ngay:s.v>=3500, nguongOf:x=>x>=3500?3500:x>=3000?3000:2500 }); }
  for(const s of doanOf('trong.nh3')){ const m=mucNH3(s.v); if(m!=='trong_muc_tieu') cong(phut.nh3,m,s.toi-s.tu);
    dsH.push({ t:s.t, tu:s.tu, toi:s.toi, muc:m, so_do:s.v, cuc:gt, ngay:s.v>=20, nguongOf:x=>x>=20?20:10 }); }
  const coTrong=dT_.length>0;
  if(coTrong){
    phut.thieu=Math.max(0,(toi-tu)/6e4-phut.co_so); if(phut.thieu>=buoc['trong.T']/6e4-1e-9) ly('thieu_so_trong');   // thiếu ít nhất 1 chu kỳ số
    const lm=lechs.length?lechs.reduce((x,y)=>x+y,0)/lechs.length:null;
    out.nhiet=lm==null?null:Object.assign(level(lm,b.d,false),{ lech_tb:lm, lech_min:Math.min(...lechs), lech_max:Math.max(...lechs), co_so:'cam_bien' });
    out.du_so=out.nhiet!=null;
  } else if(rec&&h.heater.kw==null&&(rec.suoi_kw||0)>0){
    // mô hình cần sưởi mà chưa có kW máy sưởi → không kết luận "trong mục tiêu" (luật: chưa có thông số không dùng như số thật)
    phut.nhiet.chua_tinh=(toi-tu)/6e4; ly('chua_co_thong_so_suoi'); ly(S.length?'thieu_so_trong':'khong_co_mau');
  } else if(rec){
    // ---- không có nhiệt trong chuồng: nhiệt ước tính theo mô hình nếu chạy đúng khuyến cáo — cả khung một đoạn (khí độc, ẩm vẫn theo số đo nếu có)
    out.uoc_tinh=true; const ms=toi-tu; phut.uoc_tinh=ms/6e4; const L=rec.muc;
    if(L.muc==='trong_muc_tieu') phut.nhiet.trong_muc_tieu=ms/6e4; else cong(phut.nhiet[L.phia],L.muc,ms);
    const mk=ph=>({ t:tu, t_het:toi, tu, toi, muc:L.phia===ph?L.muc:null, so_do:rec.lech, cuc:ph==='lanh'?lt:gt, nguongOf:x=>nguongNhiet(ph,x,b.d) });
    dsL.push(mk('lanh')); dsN.push(mk('nong'));
    out.nhiet=Object.assign({},L,{ lech_tb:rec.lech, lech_min:rec.lech, lech_max:rec.lech, co_so:'mo_hinh' }); out.du_so=true;
    ly(S.length?'thieu_so_trong':'khong_co_mau');
  } else ly(S.length?'thieu_so_trong':'khong_co_mau');
  out.phut=phut;
  // khí độc, ẩm luôn là số đo (uoc_tinh false); nhiệt theo out.uoc_tinh
  const gT=gapOf(buoc['trong.T']);
  for(const [ma,ds,u,mg] of [['nhiet_lanh',dsL,out.uoc_tinh,gT],['nhiet_nong',dsN,out.uoc_tinh,gT],['co2',dsC,false,gapOf(buoc['trong.co2'])],['nh3',dsH,false,gapOf(buoc['trong.nh3'])],['am_cao',dsA,false,mgRH]]){
    const r=chuoiPhatHien(ma,ds,mg,toi,truoc,u); out.phat_hien.push(...r.ra); if(r.tiep) out.noi_tiep[ma]=r.tiep; }
  return out; }

// Tổng hợp một ngày từ các kết quả danhGiaCamBien (SmartPoultry lưu kết quả cửa sổ, không lưu mẫu thô).
// Cùng giờ bắt đầu: giữ kết quả đứng sau. Cửa sổ chồng lên cửa sổ trước bị bỏ (ly_do cua_so_chong). Tỉ lệ trong mục tiêu tách số đo và ước tính.
function tongHopNgay(ds){ const moi=new Map();
  // cùng giờ bắt đầu (ví dụ tính lại khi số đến muộn, khung có thể dài hơn) → giữ kết quả đứng sau trong danh sách
  for(const x of (Array.isArray(ds)?ds:[])) if(x&&x.phut&&isFinite(x.tu_gio)&&isFinite(x.toi_gio)) moi.set(x.tu_gio,x);
  ds=[...moi.values()].sort((a,b)=>a.tu_gio-b.tu_gio||a.toi_gio-b.toi_gio);
  const z=()=>({ trong_muc_tieu:0, lanh:{theo_doi:0,can_chu_y:0,khan:0}, nong:{theo_doi:0,can_chu_y:0,khan:0}, chua_tinh:0 });
  const o={ phien_ban:VERSION, so_cua_so:0, tu_gio:null, toi_gio:null,
    phut:{ nhiet:z(), co2:{theo_doi:0,can_chu_y:0,khan:0}, nh3:{can_chu_y:0,khan:0}, am:{theo_doi:0,can_chu_y:0}, co_so:0, uoc_tinh:0, thieu:0, khong_co_cua_so:0 },
    ty_le_trong_muc_tieu:{ cam_bien:null, uoc_tinh:null }, lech:{min:null,max:null}, khi:{ T:{min:null,max:null}, co2_max:null, nh3_max:null }, suoi_kwh_uoc:0, goi_y_phut:{}, phat_hien_bao:[], ly_do:[] };
  const add=(a,b)=>{ for(const k in b){ if(typeof b[k]==='number') a[k]=(a[k]||0)+b[k]; else if(b[k]&&typeof b[k]==='object') add(a[k]=a[k]||{},b[k]); } };
  const mn=(a,b)=>b==null?a:a==null?b:Math.min(a,b), mx=(a,b)=>b==null?a:a==null?b:Math.max(a,b);
  const tl={ cam_bien:[0,0], uoc_tinh:[0,0] }, ph=new Map(); let tPrev=null, last=null;
  for(const r of ds){
    if(tPrev!=null&&r.tu_gio<tPrev){ if(!o.ly_do.includes('cua_so_chong')) o.ly_do.push('cua_so_chong'); continue; }
    if(tPrev!=null&&r.tu_gio>tPrev) o.phut.khong_co_cua_so+=(r.tu_gio-tPrev)/6e4;
    tPrev=r.toi_gio; last=r; o.so_cua_so++; if(o.tu_gio==null) o.tu_gio=r.tu_gio; o.toi_gio=r.toi_gio;
    add(o.phut,{ nhiet:r.phut.nhiet, co2:r.phut.co2, nh3:r.phut.nh3, am:r.phut.am, co_so:r.phut.co_so, uoc_tinh:r.phut.uoc_tinh, thieu:r.phut.thieu });
    const n=r.phut.nhiet, dg=n.trong_muc_tieu+['theo_doi','can_chu_y','khan'].reduce((s,m)=>s+n.lanh[m]+n.nong[m],0), key=r.uoc_tinh?'uoc_tinh':'cam_bien';
    tl[key][0]+=n.trong_muc_tieu; tl[key][1]+=dg;
    const h=(r.toi_gio-r.tu_gio)/3600e3;
    if(r.nhiet){ o.lech.min=mn(o.lech.min,r.nhiet.lech_min??r.nhiet.lech_tb); o.lech.max=mx(o.lech.max,r.nhiet.lech_max??r.nhiet.lech_tb); }
    if(r.khi){ if(r.khi.T){ o.khi.T.min=mn(o.khi.T.min,r.khi.T.min); o.khi.T.max=mx(o.khi.T.max,r.khi.T.max); } if(r.khi.co2) o.khi.co2_max=mx(o.khi.co2_max,r.khi.co2.max); if(r.khi.nh3) o.khi.nh3_max=mx(o.khi.nh3_max,r.khi.nh3.max); }
    if(r.khuyen_cao) o.suoi_kwh_uoc+=(r.khuyen_cao.suoi_kw||0)*h;
    for(const g of r.goi_y||[]) o.goi_y_phut[g]=(o.goi_y_phut[g]||0)+h*60;
    for(const c of r.ly_do||[]) if(!o.ly_do.includes(c)) o.ly_do.push(c);
    for(const p of r.phat_hien||[]) if(p.bao){ const key2=p.ma+'@'+p.tu_gio, c=ph.get(key2);
      ph.set(key2, c?Object.assign({},p,{ muc:hang(p.muc)>hang(c.muc)?p.muc:c.muc, bao_luc:mn(c.bao_luc,p.bao_luc), bao_luc_khan:mn(c.bao_luc_khan,p.bao_luc_khan), toi_gio:Math.max(c.toi_gio,p.toi_gio),
        keo_dai_phut:Math.round((Math.max(c.toi_gio,p.toi_gio)-p.tu_gio)/6e4), so_do:p.ma==='nhiet_lanh'?mn(c.so_do,p.so_do):mx(c.so_do,p.so_do) }):p); } }
  for(const k of ['cam_bien','uoc_tinh']) o.ty_le_trong_muc_tieu[k]=tl[k][1]>0?tl[k][0]/tl[k][1]:null;
  // chuỗi còn đang diễn ra chỉ khi cửa sổ cuối còn nối tiếp đúng chuỗi đó (cùng mã, cùng giờ bắt đầu)
  const cuoi=last?last.noi_tiep||{}:{};
  o.phat_hien_bao=[...ph.values()].map(p=>Object.assign({},p,{ dang_dien_ra:!!(cuoi[p.ma]&&cuoi[p.ma].tu===p.tu_gio) })).sort((a,b)=>a.tu_gio-b.tu_gio);
  return o; }

/* ---------- 14.99 (anh duyệt 25/12): ẩm từ nhiệt kế khô–ướt; phân rã giới hạn khi nóng ---------- */
/* Máy đo khô–ướt có gió thổi qua bầu ướt: e = es(Tw) − A·P·(T − Tw), A = 6,53·10⁻⁴ /K (WMO-No.8, ẩm kế Assmann; ISO 7726: gió ≥ 3–5 m/s);
   es theo Magnus trên mặt nước (WMO-No.8 phụ lục 4.B). Trả ẩm % (null nếu số vào sai). */
function amTuKhoUot(T,Tw,P){ if(!isFinite(T)||!isFinite(Tw)||Tw>T+0.05) return null; P=isFinite(P)&&P>500?P:1013.25;
  const es=t=>6.112*Math.exp(17.62*t/(243.12+t)), e=es(Math.min(Tw,T))-6.53e-4*P*(T-Math.min(Tw,T)); return Math.max(0,Math.min(100,100*e/es(T))); }
/* Phân rã giới hạn khi nóng (14.99 việc 3):
   kh = khí hậu: cảm nhận tốt nhất có thể ở đầu giàn với thiết bị tốt (giàn hiệu suất UGA tốt nhất eta15(0) khi ngoài ≥ 28°C,
        nhưng không hạ quá điểm ẩm 85% của luật giàn; gió tới trần gió có ích min(UGA, gió bão hòa)) — "quy ước: thiết bị tốt" ;
   chuong = chuồng chạy hết thiết bị theo hồ sơ (tunnel đủ quạt 50 Hz, giàn nếu được phép), đánh giá ở đầu quạt. */
function gioiHan(hp,d,To,RHo){ const h=hp.A?hp:house(hp), twb=wetbulb(To,RHo), vcap=Math.min(ugaWind(d),vsat(d));
  let Tp=To, rhp=RHo, coGian=false;
  /* làm mát bay hơi đi theo đường nhiệt kế ướt không đổi; dừng ở mức thấp hơn giữa hiệu suất giàn và ẩm 85% (luật giàn) */
  /* luật 7 sửa (14.102): tới 90% khi mát hơn cách dừng ở 85% ít nhất 1°C (quy ước, như recommend) */
  const dung=L=>{ let T2=To-eta15(0)*potential(To,RHo); if(wetbulb(T2,L)>twb){ let lo=T2,hi=To; for(let k=0;k<40;k++){ const m=(lo+hi)/2; if(wetbulb(m,L)>twb) hi=m; else lo=m; } T2=hi; } return T2; };
  if(To>=28){ let T2=dung(85), L=85; const T9=dung(90);
    if(T9<T2-0.05){ const l85=feel(T2,vcap,d)-target(d,Math.min(85,rhOfCooled(To,RHo,T2))), l90=feel(T9,vcap,d)-target(d,Math.min(90,rhOfCooled(To,RHo,T9))); if(l85-l90>=1-1e-9){ T2=T9; L=90; } }
    if(T2<To-0.05){ Tp=T2; rhp=Math.min(L,rhOfCooled(To,RHo,T2)); coGian=true; } }
  const cnK=feel(Tp,vcap,d), mtK=target(d,rhp);
  let chuong=null;
  if(h.fans.n>0){ const gOk=To>=28&&h.pad.area>0&&d>=25, sm=simulate(h,d,To,RHo,{mode:'tunnel',so_quat:h.fans.n,hz:50,gian:gOk});
    const useG=gOk&&sm.rh_dau_quat<=85, sm2=useG?sm:simulate(h,d,To,RHo,{mode:'tunnel',so_quat:h.fans.n,hz:50,gian:false});
    const cn=feel(sm2.dau_quat,sm2.gio,d), mt=target(d,sm2.rh_dau_quat); chuong={ t:sm2.dau_quat, rh:sm2.rh_dau_quat, gio:sm2.gio, gian:useG, cn, mt, lech:cn-mt };
    /* cách tốt nhất của mô hình (giàn hẹn giờ, luật giàn theo tuổi) có thể tốt hơn "đủ quạt + giàn liên tục" → lấy cách tốt hơn (soát 14.99 v2) */
    const rc=recommend(h,d,To,RHo), k=rc.khi||{}, tq=k.dau_quat??k.t, rq=k.rh_dau_quat??k.rh;
    if(tq!=null&&rq!=null){ const cnR=feel(tq,rc.gio||0,d), mtR=target(d,rq); if(cnR-mtR<chuong.lech) chuong={ t:tq, rh:rq, gio:rc.gio||0, gian:!!rc.gian, cn:cnR, mt:mtR, lech:cnR-mtR, theo_khuyen_cao:true }; } }
  return { twb, gio_co_ich:vcap, kh:{ t:Tp, rh:rhp, gio:vcap, gian:coGian, cn:cnK, mt:mtK, lech:cnK-mtK }, chuong, vung_tren:upperBand(d) };
}
const API={ VERSION, heSoAm, heSoAmDo, amTuKhoUot, gioiHan, phanLoaiGioiHan, nguongBom, tpToiThieu, phiTheoNhiet, COBB_AP, ON_MIN, gianTheoPhi, phiTuNghi, inlets, henGio, fanVach, tunQ, hzFor, simulate, rhAtMeasuredT, CHILL, ROSS_PO, bird, target, cobbT, feel, windCurve, rT, AH, RHof, wetbulb, potential, eta15, level, house, recommend, diagnose, levelFromMeasure, upperBand, cobbWind, ugaWind, vsat, danhGiaCamBien, tongHopNgay };
if(typeof module!=='undefined'&&module.exports) module.exports=API; else root.ClimateCore=API;
})(typeof self!=='undefined'?self:this);
