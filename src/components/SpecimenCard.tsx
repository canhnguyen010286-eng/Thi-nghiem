import {
  Beaker,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  FlaskConical,
  Gauge,
  Hand,
  Ruler,
  Scale,
  TestTube,
  Thermometer
} from 'lucide-react';
import {
  APPARATUS_LIST,
  APPARATUS_MAP,
  ApparatusId,
  LiquidSpec,
  SPECIMENS,
  SpecimenId,
  SpecimenSpec,
  StationId
} from '../data/labCatalog';

export type OverviewCardMode = 'specimen' | 'apparatus';

interface SpecimenCardProps {
  mode: OverviewCardMode;
  onChangeMode: (mode: OverviewCardMode) => void;
  specimen: SpecimenSpec;
  onInspectSpecimen: (id: SpecimenId) => void;
  apparatusId: ApparatusId;
  onInspectApparatus: (id: ApparatusId) => void;
  liquid: LiquidSpec;
  station: StationId;
  selectedSpecimenId: SpecimenId;
  floats: boolean;
  submergedFraction: number;
  weightN: number;
  open: boolean;
  onToggleOpen: () => void;
}

const STATION_LABEL: Record<StationId, string> = {
  tray: 'Trên khay gỗ',
  scale: 'Trên đĩa cân điện tử',
  cylinder: 'Trong ống đong 250 mL',
  overflow: 'Trong bình tràn',
  dynamometer: 'Treo trên lực kế lò xo',
  caliper: 'Kẹp trên thước kẹp Vernier'
};

interface ApparatusSpecMeta {
  short: string;
  accent: string;
  icon: typeof Scale;
  range: string;
  accuracy: string;
  material: string;
  role: string;
  note: string;
}

const APPARATUS_META: Record<Exclude<ApparatusId, 'overview'>, ApparatusSpecMeta> = {
  scale: {
    short: 'Cân',
    accent: '#0284c7',
    icon: Scale,
    range: '0 – 2000 g',
    accuracy: '±0.1 g (d = 0.1 g)',
    material: 'Vỏ ABS · Đĩa inox 304',
    role: 'Đo khối lượng (m)',
    note: 'Mặc định tắt nguồn (OFF). Bấm nút đỏ trên cân hoặc nút Bật cân rồi đặt mẫu vật lên để đo.'
  },
  cylinder: {
    short: 'Ống đong',
    accent: '#0891b2',
    icon: Droplets,
    range: '0 – 250 mL',
    accuracy: '±1.0 mL / 20°C',
    material: 'Thủy tinh Borosilicate 3.3',
    role: 'Đo thể tích dâng nước',
    note: 'Đọc mực chất lỏng ngang tầm mắt ở đáy mặt khum lõm meniscus; tự giãn nở nhẹ theo nhiệt độ.'
  },
  overflow: {
    short: 'Bình tràn',
    accent: '#0d9488',
    icon: Beaker,
    range: 'Cốc hứng 100 mL',
    accuracy: '±1.0 mL',
    material: 'Thủy tinh · Vòi đồng thau',
    role: 'Đo V theo Archimedes',
    note: 'Phần chất lỏng tràn qua vòi đồng sang cốc hứng bằng đúng thể tích phần vật chìm trong chất lỏng.'
  },
  dynamometer: {
    short: 'Lực kế',
    accent: '#d97706',
    icon: Gauge,
    range: '0 – 5.0 N',
    accuracy: '±0.05 N',
    material: 'Giá gang · Lò xo thép',
    role: 'Đo trọng lượng P = m·g',
    note: 'Lò xo xoắn ốc 3D giãn tỉ lệ với lực treo và dao động nhẹ khi có gió hoặc dòng không khí.'
  },
  caliper: {
    short: 'Thước kẹp',
    accent: '#475569',
    icon: Ruler,
    range: '0 – 150 mm',
    accuracy: '±0.1 mm',
    material: 'Thép không gỉ CNC',
    role: 'Đo kích thước vật rắn',
    note: 'Hàm kẹp trượt ôm khít chiều rộng mẫu vật để tính kích thước hoặc kiểm chứng thể tích hình học.'
  },
  thermometer: {
    short: 'Nhiệt kế',
    accent: '#dc2626',
    icon: Thermometer,
    range: '-10°C – 110°C',
    accuracy: '±1°C',
    material: 'Ống thủy tinh · Cồn đỏ',
    role: 'Theo dõi nhiệt độ',
    note: 'Nhiệt độ ảnh hưởng đến khối lượng riêng không khí ρ_kk(T) và độ giãn nở nhiệt của chất lỏng.'
  },
  lamp: {
    short: 'Đèn cồn',
    accent: '#ea580c',
    icon: Flame,
    range: 'Nhiệt tăng ~28°C',
    accuracy: 'Ngọn lửa 2 lớp',
    material: 'Thủy tinh · Cổ đồng',
    role: 'Gia nhiệt thí nghiệm',
    note: 'Ngọn lửa nghiêng theo hướng gió thực tế và tạo hơi nước trên cốc khi nhiệt độ vượt 58°C.'
  },
  beaker: {
    short: 'Cốc',
    accent: '#2563eb',
    icon: Beaker,
    range: '250 mL',
    accuracy: '±5 mL (tham chiếu)',
    material: 'Thủy tinh chịu nhiệt Pyrex',
    role: 'Chứa mẫu chất lỏng',
    note: 'Đồng bộ màu sắc và độ trong suốt theo chất lỏng thí nghiệm (nước cất, nước muối, dầu, cồn).'
  },
  flask: {
    short: 'Tam giác',
    accent: '#0369a1',
    icon: FlaskConical,
    range: '250 mL',
    accuracy: 'Nút thủy tinh nhám',
    material: 'Thủy tinh Erlenmeyer',
    role: 'Lưu trữ dung dịch CuSO₄',
    note: 'Thiết kế cổ hẹp hạn chế bay hơi và dễ lắc đều dung dịch trong các bài thực hành KHTN.'
  },
  rack: {
    short: 'Kệ ống',
    accent: '#7c3aed',
    icon: TestTube,
    range: '4 ống nghiệm',
    accuracy: 'Kèm bình tia nước cất',
    material: 'Gỗ sồi · Chốt đồng thau',
    role: 'Giá để chỉ thị màu',
    note: 'Giữ an toàn 4 ống dung dịch chỉ thị màu sắc và bình tia hỗ trợ rửa dụng cụ đo.'
  },
  book: {
    short: 'Sách',
    accent: '#1e3a8a',
    icon: BookOpen,
    range: 'Giáo trình THCS',
    accuracy: 'Bìa cứng dập nhũ',
    material: 'Vải navy · Góc đồng thau',
    role: 'Tài liệu tham khảo',
    note: 'Sách "Khoa học Tự nhiên Nâng cao" đặt bên phải bàn để tra cứu công thức D = m/V và lực đẩy Archimedes.'
  }
};

const INSPECTABLE_APPARATUS = APPARATUS_LIST.filter(
  (a): a is typeof a & { id: Exclude<ApparatusId, 'overview'> } => a.id !== 'overview'
);

export function SpecimenCard({
  mode,
  onChangeMode,
  specimen,
  onInspectSpecimen,
  apparatusId,
  onInspectApparatus,
  liquid,
  station,
  selectedSpecimenId,
  floats,
  submergedFraction,
  weightN,
  open,
  onToggleOpen
}: SpecimenCardProps) {
  const safeAppId: Exclude<ApparatusId, 'overview'> =
    apparatusId === 'overview' ? 'scale' : apparatusId;
  const appInfo = APPARATUS_MAP[safeAppId];
  const appMeta = APPARATUS_META[safeAppId];
  const AppIcon = appMeta.icon;
  const isPlacedHere = selectedSpecimenId === specimen.id ? station : 'tray';

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        className="fixed top-14 left-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-600/50 text-xs font-medium text-slate-100 shadow-lg cursor-pointer hover:bg-slate-800 transition-colors"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.90)' }}
      >
        {mode === 'specimen' ? (
          <>
            <span
              className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0"
              style={{ backgroundColor: specimen.swatch }}
            />
            <span>Sơ lược: {specimen.name}</span>
          </>
        ) : (
          <>
            <AppIcon className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Sơ lược: {appMeta.short}</span>
          </>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
      </button>
    );
  }

  return (
    <aside
      className="fixed top-14 left-4 z-10 w-[280px] rounded-xl border border-slate-600/45 text-slate-100 shadow-xl overflow-hidden"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.90)' }}
    >
      {/* Top Mode Switcher */}
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 border-b border-slate-700/70 bg-slate-950/40">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeMode('specimen')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
              mode === 'specimen'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Vật mẫu (6)
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('apparatus')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
              mode === 'apparatus'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Dụng cụ (11)
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
          title="Thu gọn sơ lược"
          aria-label="Thu gọn sơ lược"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>

      {mode === 'specimen' ? (
        <>
          {/* Quick Selector for all 6 specimens */}
          <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-slate-800/80 overflow-x-auto no-scrollbar">
            {SPECIMENS.map((s) => {
              const active = s.id === specimen.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onInspectSpecimen(s.id)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono-num whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-900 border-white font-semibold'
                      : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                  title={s.name}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0 border border-black/25"
                    style={{ backgroundColor: s.swatch }}
                  />
                  <span>{s.symbol}</span>
                </button>
              );
            })}
          </div>

          {/* Specimen Header */}
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-slate-700/60">
            <div
              className="w-9 h-9 rounded-lg border border-white/20 shrink-0 flex items-center justify-center text-[10px] font-bold font-mono-num text-white shadow-inner"
              style={{ backgroundColor: specimen.swatch }}
            >
              {specimen.symbol}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{specimen.name}</div>
              <div className="text-[11px] text-slate-300 truncate">{specimen.material}</div>
            </div>
          </div>

          {/* Physical Spec Grid */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 px-3.5 py-2.5 text-[11px] border-b border-slate-700/60">
            <div>
              <div className="text-slate-400">Khối lượng chuẩn</div>
              <div className="font-mono-num text-xs font-semibold text-sky-300">
                {specimen.massG.toFixed(1)} g
              </div>
            </div>
            <div>
              <div className="text-slate-400">Thể tích chuẩn</div>
              <div className="font-mono-num text-xs font-semibold text-cyan-300">
                {specimen.volumeCm3.toFixed(1)} cm³
              </div>
            </div>
            <div>
              <div className="text-slate-400">Khối lượng riêng</div>
              <div className="font-mono-num text-xs font-semibold text-white">
                {specimen.density.toFixed(2)} g/cm³
              </div>
            </div>
            <div>
              <div className="text-slate-400">Trọng lượng (P)</div>
              <div className="font-mono-num text-xs font-semibold text-amber-200">
                {weightN.toFixed(2)} N
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between pt-1 border-t border-slate-800/80">
              <span className="text-slate-400">Kích thước</span>
              <span className="font-mono-num text-slate-200">
                {specimen.widthMm.toFixed(1)} × {specimen.depthMm.toFixed(1)} × {specimen.heightMm.toFixed(1)} mm
              </span>
            </div>
          </div>

          {/* Behavior & Educational Note */}
          <div className="px-3.5 py-2.5 space-y-1.5 text-[11px] leading-relaxed">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Trong {liquid.name}</span>
              <span className={`font-medium ${floats ? 'text-emerald-300' : 'text-sky-300'}`}>
                {floats ? `Nổi (${Math.round(submergedFraction * 100)}% chìm)` : 'Chìm hoàn toàn'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Vị trí hiện tại</span>
              <span className="text-slate-200 text-right">{STATION_LABEL[isPlacedHere]}</span>
            </div>
            <p className="text-slate-300 pt-1.5 border-t border-slate-800/80">{specimen.note}</p>
          </div>

          {/* Drag Hint */}
          <div className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-950/55 text-[11px] text-sky-200 border-t border-slate-700/60">
            <Hand className="w-3.5 h-3.5 shrink-0 text-sky-300" />
            <span>Kéo-thả vật mẫu từ khay lên dụng cụ để đo</span>
          </div>
        </>
      ) : (
        <>
          {/* Quick Selector for all 11 lab apparatus items */}
          <div className="flex flex-wrap items-center gap-1 px-2.5 py-1.5 border-b border-slate-800/80">
            {INSPECTABLE_APPARATUS.map((item) => {
              const meta = APPARATUS_META[item.id];
              const active = item.id === safeAppId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onInspectApparatus(item.id)}
                  className={`px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-slate-100 text-slate-900 border-white font-semibold'
                      : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {meta.short}
                </button>
              );
            })}
          </div>

          {/* Apparatus Header */}
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-slate-700/60">
            <div
              className="w-9 h-9 rounded-lg border border-white/20 shrink-0 flex items-center justify-center text-white shadow-inner"
              style={{ backgroundColor: appMeta.accent }}
            >
              <AppIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{appInfo.name}</div>
              <div className="text-[11px] text-slate-300 truncate">{appInfo.subtitle}</div>
            </div>
          </div>

          {/* Structured Spec Grid matching Specimen Card */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 px-3.5 py-2.5 text-[11px] border-b border-slate-700/60">
            <div>
              <div className="text-slate-400">Phạm vi / Cỡ</div>
              <div className="font-mono-num text-xs font-semibold text-sky-300 leading-tight">
                {appMeta.range}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Độ chính xác</div>
              <div className="font-mono-num text-xs font-semibold text-cyan-300 leading-tight">
                {appMeta.accuracy}
              </div>
            </div>
            <div className="col-span-2 flex items-center justify-between pt-1 border-t border-slate-800/80 gap-2">
              <span className="text-slate-400 shrink-0">Cấu tạo</span>
              <span className="text-slate-200 text-right truncate">{appMeta.material}</span>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">Chức năng</span>
              <span className="text-amber-200 text-right truncate">{appMeta.role}</span>
            </div>
          </div>

          {/* Summary & Highlights */}
          <div className="px-3.5 py-2.5 space-y-1.5 text-[11px] leading-relaxed">
            <p className="text-slate-200">{appMeta.note}</p>
            <ul className="pt-1.5 border-t border-slate-800/80 space-y-0.5 text-slate-300 list-disc pl-3.5">
              {appInfo.upgrades.map((u, idx) => (
                <li key={idx}>{u}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </aside>
  );
}
