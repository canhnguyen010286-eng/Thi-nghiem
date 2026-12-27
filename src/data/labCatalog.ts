export type SpecimenId = 'copper' | 'iron' | 'aluminum' | 'oak' | 'stone' | 'cork';

export type StationId = 'tray' | 'scale' | 'cylinder' | 'overflow' | 'dynamometer' | 'caliper';

export type LiquidId = 'water' | 'saltwater' | 'oil' | 'alcohol';

export type ScaleUnit = 'g' | 'kg' | 'oz';

export type ApparatusId =
  | 'overview'
  | 'scale'
  | 'cylinder'
  | 'overflow'
  | 'dynamometer'
  | 'caliper'
  | 'thermometer'
  | 'lamp'
  | 'beaker'
  | 'flask'
  | 'rack'
  | 'book';

export interface SpecimenSpec {
  id: SpecimenId;
  name: string;
  symbol: string;
  material: string;
  massG: number;       // Khối lượng chuẩn (g)
  volumeCm3: number;   // Thể tích chuẩn (cm³ = mL)
  density: number;     // g/cm³
  widthMm: number;     // Kích thước đo bằng thước kẹp
  heightMm: number;
  depthMm: number;
  swatch: string;
  shape: 'cube' | 'cylinder' | 'prism' | 'block' | 'stone' | 'cork';
  note: string;
}

export interface LiquidSpec {
  id: LiquidId;
  name: string;
  formula: string;
  density: number;     // g/cm³
  colorHex: number;
  surfaceHex: number;
  swatch: string;
  opacity: number;
  attenuationHex: number;
  beta: number;        // Hệ số giãn nở thể tích theo nhiệt độ (/°C)
}

export interface ApparatusInfo {
  id: ApparatusId;
  name: string;
  subtitle: string;
  upgrades: string[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface MeasurementRecord {
  id: string;
  timestamp: string;
  specimenName: string;
  symbol: string;
  liquidName: string;
  massG: number;
  volumeMl: number;
  densityCalc: number;
  densityStd: number;
  errorPct: number;
  weightN: number;
  buoyancyN: number;
  floats: boolean;
  windMps: number;
  temperatureC: number;
  driftG?: number;
}

export const SPECIMENS: SpecimenSpec[] = [
  {
    id: 'copper',
    name: 'Khối Đồng',
    symbol: 'Cu',
    material: 'Đồng nguyên chất phay xước',
    massG: 224.0,
    volumeCm3: 25.0,
    density: 8.96,
    widthMm: 29.2,
    heightMm: 29.2,
    depthMm: 29.2,
    swatch: '#c8714a',
    shape: 'cube',
    note: 'Chìm hoàn toàn trong mọi chất lỏng thí nghiệm. Bề mặt vát cạnh CNC có khắc ký hiệu Cu.'
  },
  {
    id: 'iron',
    name: 'Quả cân Sắt',
    symbol: 'Fe',
    material: 'Thép tiện rãnh đồng tâm',
    massG: 236.1,
    volumeCm3: 30.0,
    density: 7.87,
    widthMm: 30.0,
    heightMm: 42.5,
    depthMm: 30.0,
    swatch: '#4a5568',
    shape: 'cylinder',
    note: 'Trụ sắt có khoen treo bằng thép không gỉ dùng trực tiếp với lực kế lò xo.'
  },
  {
    id: 'aluminum',
    name: 'Khối Nhôm',
    symbol: 'Al',
    material: 'Nhôm anodized mờ satin',
    massG: 94.5,
    volumeCm3: 35.0,
    density: 2.70,
    widthMm: 34.0,
    heightMm: 30.0,
    depthMm: 34.0,
    swatch: '#cbd5e1',
    shape: 'prism',
    note: 'Khối nhẹ hơn đồng và sắt gần 3 lần dù có thể tích lớn hơn.'
  },
  {
    id: 'oak',
    name: 'Khối Gỗ Sồi',
    symbol: 'Oak',
    material: 'Gỗ sồi vân nổi tự nhiên',
    massG: 27.2,
    volumeCm3: 40.0,
    density: 0.68,
    widthMm: 38.0,
    heightMm: 30.0,
    depthMm: 35.0,
    swatch: '#a67546',
    shape: 'block',
    note: 'Nổi trên nước cất và nước muối (phần chìm đúng bằng tỉ lệ ρ vật / ρ chất lỏng).'
  },
  {
    id: 'stone',
    name: 'Đá Cuội Suối',
    symbol: 'SiO₂',
    material: 'Đá granit hạt mịn tự nhiên',
    massG: 72.2,
    volumeCm3: 28.0,
    density: 2.58,
    widthMm: 36.4,
    heightMm: 27.8,
    depthMm: 31.2,
    swatch: '#7e8388',
    shape: 'stone',
    note: 'Vật rắn không đều hình học — cần đo thể tích bằng phương pháp dâng nước hoặc bình tràn.'
  },
  {
    id: 'cork',
    name: 'Nút Bần (Li-e)',
    symbol: 'Cork',
    material: 'Vỏ cây bần xốp đàn hồi',
    massG: 9.0,
    volumeCm3: 32.0,
    density: 0.28,
    widthMm: 34.5,
    heightMm: 36.0,
    depthMm: 34.5,
    swatch: '#c49a6c',
    shape: 'cork',
    note: 'Khối lượng riêng rất nhỏ, nổi cao trên mặt nước, dầu và cả cồn 90°.'
  }
];

export const LIQUIDS: LiquidSpec[] = [
  {
    id: 'water',
    name: 'Nước cất',
    formula: 'H₂O',
    density: 1.0,
    colorHex: 0x38bdf8,
    surfaceHex: 0x7dd3fc,
    swatch: '#38bdf8',
    opacity: 0.44,
    attenuationHex: 0x0284c7,
    beta: 0.00021
  },
  {
    id: 'saltwater',
    name: 'Nước muối bão hòa',
    formula: 'NaCl(aq)',
    density: 1.18,
    colorHex: 0x14b8a6,
    surfaceHex: 0x5eead4,
    swatch: '#14b8a6',
    opacity: 0.48,
    attenuationHex: 0x0f766e,
    beta: 0.00029
  },
  {
    id: 'oil',
    name: 'Dầu thực vật',
    formula: 'Lipid',
    density: 0.90,
    colorHex: 0xeab308,
    surfaceHex: 0xfde047,
    swatch: '#eab308',
    opacity: 0.56,
    attenuationHex: 0xa16207,
    beta: 0.00075
  },
  {
    id: 'alcohol',
    name: 'Cồn thí nghiệm 90°',
    formula: 'C₂H₅OH',
    density: 0.79,
    colorHex: 0xc084fc,
    surfaceHex: 0xe9d5ff,
    swatch: '#a855f7',
    opacity: 0.36,
    attenuationHex: 0x7e22ce,
    beta: 0.00112
  }
];

export const APPARATUS_LIST: ApparatusInfo[] = [
  {
    id: 'overview',
    name: 'Toàn cảnh bàn thí nghiệm',
    subtitle: 'Bàn phenolic chống hóa chất với đầy đủ 10+ cụm thiết bị nâng cấp',
    upgrades: [
      'Chiếu sáng studio 3 điểm + phản xạ kim loại/thủy tinh RoomEnvironment',
      'Khay gỗ óc chó lót nỉ giữ 6 mẫu vật chuẩn hóa PBR',
      'Tấm lót định vị milimet, bóng tiếp xúc grounding dưới mọi vật thể'
    ],
    cameraPos: [0.15, 5.45, 10.6],
    cameraTarget: [0.0, 0.72, 0.55]
  },
  {
    id: 'scale',
    name: 'Cân điện tử độ chính xác',
    subtitle: 'Sai số ±0.1 g · Tải tối đa 2000 g · Tự động trừ bì',
    upgrades: [
      'Thân vỏ vát cạnh đúc + chân đế cao su chống trượt + bọt thủy cân bằng',
      'Mặt đĩa inox phay xước (anisotropic) lún nhẹ theo khối lượng thực',
      'Màn hình LCD động cập nhật số liệu trực tiếp, thanh ổn định & nút Tare/Unit/Power'
    ],
    cameraPos: [-2.85, 2.15, 3.85],
    cameraTarget: [-2.85, 0.55, 0.82]
  },
  {
    id: 'cylinder',
    name: 'Ống đong chia vạch 250 mL',
    subtitle: 'Thủy tinh Borosilicate 3.3 · Mặt khum lõm meniscus',
    upgrades: [
      'Đế lục giác loe chống lật + vòng silicone bảo vệ chống va đập',
      'Vạch chia sắc nét độ phân giải cao (từng 10 mL, nhãn ±1.0 mL / 20°C)',
      'Mặt nước cong meniscus thực tế, gợn sóng khi thả vật & bọt khí nổi lên'
    ],
    cameraPos: [-0.95, 2.75, 4.15],
    cameraTarget: [-0.95, 1.38, -0.35]
  },
  {
    id: 'overflow',
    name: 'Bình tràn & Cốc hứng',
    subtitle: 'Đo thể tích vật rắn bằng định luật Archimedes',
    upgrades: [
      'Thân bình Lathe dày dặn kèm vòi đồng nghiêng chính xác (TubeGeometry)',
      'Tia nước tràn chảy cong thực tế xuống cốc hứng chia vạch đặt ngay bên dưới',
      'Tự động dâng mực nước cốc hứng bằng đúng phần thể tích vật chìm'
    ],
    cameraPos: [1.55, 2.35, 4.15],
    cameraTarget: [1.15, 0.9, -0.35]
  },
  {
    id: 'dynamometer',
    name: 'Lực kế lò xo (0–5 N)',
    subtitle: 'Giá đỡ gang đúc · Lò xo xoắn ốc 3D đàn hồi thực',
    upgrades: [
      'Lò xo thép xoắn ốc 3D (TubeGeometry) giãn vật lý theo F = m·g',
      'Ống kính bảo vệ trong suốt, thước chia kép N/g rõ nét và kim đỏ trượt',
      'Chân đế gang nặng, trụ inox, khớp nối chữ thập và móc treo chữ S bằng đồng'
    ],
    cameraPos: [3.2, 2.9, 4.5],
    cameraTarget: [3.15, 1.85, -0.55]
  },
  {
    id: 'caliper',
    name: 'Thước kẹp Vernier & Thước thép',
    subtitle: 'Đo kích thước chính xác tới 0.1 mm',
    upgrades: [
      'Thân thước inox vát cạnh với thang chia mm khắc laser độ phân giải cao',
      'Hàm kẹp di động trượt tự động ôm khít bề rộng của mẫu vật đang chọn',
      'Bổ sung thanh đo độ sâu, con lăn ngón cái và ốc khóa hành trình'
    ],
    cameraPos: [0.35, 2.0, 4.35],
    cameraTarget: [0.35, 0.25, 2.05]
  },
  {
    id: 'thermometer',
    name: 'Nhiệt kế cồn & Giá đỡ',
    subtitle: 'Thang đo -10°C đến 110°C · Đồng bộ nhiệt độ chất lỏng',
    upgrades: [
      'Ống mao quản thủy tinh trong suốt đặt trên nền men trắng chia độ xanh/đỏ',
      'Bầu chứa cồn đỏ phát sáng tinh tế & cột chất lỏng dâng mượt theo nhiệt độ',
      'Chân đế đồng thau kèm khớp kẹp xoay góc quan sát thuận tiện'
    ],
    cameraPos: [-1.8, 2.8, 2.6],
    cameraTarget: [-2.05, 1.45, -1.35]
  },
  {
    id: 'lamp',
    name: 'Đèn cồn thí nghiệm',
    subtitle: 'Bình thủy tinh giác cạnh · Ngọn lửa đa lớp & ánh sáng ấm',
    upgrades: [
      'Thân đèn bo tròn đa giác Lathe, cổ đồng khía nhám giữ bấc cotton bện',
      'Nắp chụp tắt lửa bằng thủy tinh đặt gọn bên cạnh khi đèn đang cháy',
      'Ngọn lửa 2 lớp (lõi xanh + quầng cam dao động) tỏa sáng thực lên bàn & tỏa hơi nước'
    ],
    cameraPos: [0.15, 1.75, 2.85],
    cameraTarget: [0.15, 0.55, -1.8]
  },
  {
    id: 'beaker',
    name: 'Cốc thủy tinh Pyrex 250 mL',
    subtitle: 'Thành dày loe miệng · Mỏ rót & thang chia men xanh',
    upgrades: [
      'Hình khối thủy tinh chuẩn LatheGeometry kèm lớp thành trong/ngoài',
      'Hiệu ứng hơi nước bốc lên khi nhiệt độ chất lỏng vượt quá 65°C',
      'Cập nhật màu dung dịch & độ trong suốt theo chất lỏng thí nghiệm'
    ],
    cameraPos: [-2.5, 2.2, 2.6],
    cameraTarget: [-2.85, 0.65, -1.35]
  },
  {
    id: 'flask',
    name: 'Bình tam giác Erlenmeyer',
    subtitle: 'Dung tích 250 mL · Cổ bo tròn & nhãn nhám ghi chú',
    upgrades: [
      'Đường cong chuẩn Erlenmeyer độ phân giải cao kèm nút thủy tinh nhám',
      'Nhãn trắng mờ cổ điển và thang vạch chia sắc nét chống trôi mờ',
      'Dung dịch xanh CuSO₄ lấp lánh tạo chiều sâu quang học chân thực'
    ],
    cameraPos: [2.2, 2.1, 2.55],
    cameraTarget: [2.35, 0.72, -1.75]
  },
  {
    id: 'rack',
    name: 'Kệ ống nghiệm & Phụ kiện bàn',
    subtitle: 'Giá gỗ sồi 2 tầng · 4 ống nghiệm chỉ thị · Bình tia nước cất',
    upgrades: [
      'Giá gỗ sồi vân thật có chốt đồng, chứa 4 dung dịch chỉ thị màu sắc khác nhau',
      'Bình tia nước cất (Wash Bottle) với vòi cong TubeGeometry linh hoạt',
      'Kính lúp khung đồng để bàn tăng độ chân thực không gian phòng lab'
    ],
    cameraPos: [4.25, 2.45, 2.3],
    cameraTarget: [4.35, 0.85, -1.55]
  },
  {
    id: 'book',
    name: 'Sách Khoa học Tự nhiên Nâng cao',
    subtitle: 'Giáo trình thực hành THCS · Bìa cứng dập nhũ vàng',
    upgrades: [
      'Bìa vải xanh navy dập chữ vàng sắc nét kèm biểu tượng nguyên tử',
      'Gáy sách bo tròn có nhãn tên đầy đủ & mép giấy nhiều lớp chân thực',
      'Góc bọc đồng thau tinh tế kèm dải ruy-băng đánh dấu trang đỏ sẫm'
    ],
    cameraPos: [3.65, 2.55, 3.85],
    cameraTarget: [3.65, 0.25, 1.75]
  }
];

export const APPARATUS_MAP: Record<ApparatusId, ApparatusInfo> = APPARATUS_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ApparatusId, ApparatusInfo>
);

export const SPECIMEN_MAP: Record<SpecimenId, SpecimenSpec> = SPECIMENS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SpecimenId, SpecimenSpec>
);

export const LIQUID_MAP: Record<LiquidId, LiquidSpec> = LIQUIDS.reduce(
  (acc, l) => {
    acc[l.id] = l;
    return acc;
  },
  {} as Record<LiquidId, LiquidSpec>
);

export function formatScaleValue(massG: number, unit: ScaleUnit): string {
  if (unit === 'kg') return (massG / 1000).toFixed(4);
  if (unit === 'oz') return (massG * 0.03527396).toFixed(2);
  return massG.toFixed(1);
}

export function computePhysics(
  specimen: SpecimenSpec,
  liquid: LiquidSpec,
  baseVolumeMl: number,
  temperatureC = 25,
  windMps = 0
) {
  const deltaT = temperatureC - 20;
  // Air density by ideal gas law at 1 atm (kg/m³ ≈ g/L)
  const airDensityKgM3 = 1.204 * (293.15 / (273.15 + temperatureC));
  // Buoyancy correction of air acting on the specimen during weighing (g)
  const airBuoyancyG = (specimen.volumeCm3 * 1e-6) * airDensityKgM3 * 1000;
  // Effective liquid density adjusts for thermal expansion
  const effectiveLiquidDensity = liquid.density / (1 + liquid.beta * deltaT);
  // Base liquid volume thermal expansion (mL)
  const thermalVolDeltaMl = baseVolumeMl * liquid.beta * deltaT;
  const expandedBaseMl = baseVolumeMl + thermalVolDeltaMl;

  const floats = specimen.density < effectiveLiquidDensity;
  const submergedFraction = floats ? specimen.density / effectiveLiquidDensity : 1.0;
  const displacedMl = Number((specimen.volumeCm3 * submergedFraction).toFixed(2));
  const finalVolumeMl = Number((expandedBaseMl + displacedMl).toFixed(2));

  const g = 9.81;
  // Apparent mass in ambient air (includes subtle thermal drift ~0.002 g/°C)
  const thermalDriftG = deltaT * 0.0025;
  const apparentMassG = Math.max(0.1, specimen.massG - airBuoyancyG + thermalDriftG);
  const weightN = (apparentMassG / 1000) * g;
  const buoyancyN = (displacedMl / 1000) * effectiveLiquidDensity * g;
  const apparentWeightN = Math.max(0, weightN - buoyancyN);
  // Estimated random wind-induced error amplitude (g)
  const windNoiseAmpG = windMps > 0 ? Math.min(1.8, (windMps * windMps * 0.09 + windMps * 0.08) * (specimen.volumeCm3 / 28)) : 0;

  return {
    airDensityKgM3,
    airBuoyancyG,
    effectiveLiquidDensity,
    thermalVolDeltaMl,
    expandedBaseMl,
    apparentMassG,
    windNoiseAmpG,
    floats,
    submergedFraction,
    displacedMl,
    finalVolumeMl,
    weightN,
    buoyancyN,
    apparentWeightN
  };
}
