import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Layers,
  RotateCcw,
  Ruler,
  Scale,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  APPARATUS_LIST,
  ApparatusId,
  LIQUIDS,
  LiquidId,
  SPECIMENS,
  ScaleUnit,
  SpecimenId,
  StationId
} from '../data/labCatalog';

type DockTab = 'specimens' | 'stations' | 'liquid' | 'camera';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedSpecimen: SpecimenId;
  onSelectSpecimen: (id: SpecimenId) => void;
  station: StationId;
  onChangeStation: (station: StationId) => void;
  liquid: LiquidId;
  onChangeLiquid: (id: LiquidId) => void;
  baseVolumeMl: number;
  onChangeVolume: (ml: number) => void;
  temperatureC: number;
  onChangeTemp: (c: number) => void;
  windMps: number;
  onChangeWind: (v: number) => void;
  lampOn: boolean;
  onToggleLamp: () => void;
  scaleUnit: ScaleUnit;
  onCycleUnit: () => void;
  onTare: () => void;
  isTared: boolean;
  scalePowered: boolean;
  onTogglePower: () => void;
  focusedApparatus: ApparatusId;
  onFocusApparatus: (id: ApparatusId) => void;
  exploded: boolean;
  onToggleExploded: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
}

const STATION_BUTTONS: { id: StationId; label: string; focus: ApparatusId }[] = [
  { id: 'tray', label: 'Khay mẫu', focus: 'overview' },
  { id: 'scale', label: 'Cân điện tử', focus: 'scale' },
  { id: 'cylinder', label: 'Ống đong', focus: 'cylinder' },
  { id: 'overflow', label: 'Bình tràn', focus: 'overflow' },
  { id: 'dynamometer', label: 'Lực kế lò xo', focus: 'dynamometer' },
  { id: 'caliper', label: 'Thước kẹp', focus: 'caliper' }
];

export function ControlDock({
  collapsed,
  onToggleCollapse,
  selectedSpecimen,
  onSelectSpecimen,
  station,
  onChangeStation,
  liquid,
  onChangeLiquid,
  baseVolumeMl,
  onChangeVolume,
  temperatureC,
  onChangeTemp,
  windMps,
  onChangeWind,
  lampOn,
  onToggleLamp,
  scaleUnit,
  onCycleUnit,
  onTare,
  isTared,
  scalePowered,
  onTogglePower,
  focusedApparatus,
  onFocusApparatus,
  exploded,
  onToggleExploded,
  soundOn,
  onToggleSound
}: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('stations');

  return (
    <div
      className="fixed bottom-4 left-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-300 ease-out"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 34px))'
          : 'translate(-50%, 0)',
        width: 'min(940px, 95vw)'
      }}
    >
      {/* Collapse toggle handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto flex items-center gap-1.5 px-4 py-1 text-xs font-medium text-slate-100 rounded-t-lg border border-b-0 border-slate-600/50 cursor-pointer hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
        title="Ẩn / hiện bảng điều khiển (phím H)"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Mở bảng điều khiển</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Ẩn bảng điều khiển</span>
          </>
        )}
      </button>

      {/* Solid translucent dock body (zero backdrop-filter over WebGL) */}
      <div
        className="pointer-events-auto w-full rounded-xl border border-slate-600/45 shadow-2xl overflow-hidden text-slate-100"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
      >
        {/* Tab bar */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-700/70">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'stations' as DockTab, label: 'Đặt mẫu & Đo', icon: Scale },
              { id: 'specimens' as DockTab, label: '6 Mẫu vật', icon: Layers },
              { id: 'liquid' as DockTab, label: 'Chất lỏng & Nhiệt', icon: Droplets },
              { id: 'camera' as DockTab, label: 'Góc nhìn & Chi tiết', icon: Ruler }
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleExploded}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                exploded
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'border-slate-600/70 text-slate-300 hover:bg-slate-800'
              }`}
              title="Tách rời các bộ phận để xem cấu tạo nâng cấp"
            >
              {exploded ? 'Thu gọn chi tiết' : 'Tách chi tiết'}
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="p-1.5 rounded-lg border border-slate-600/70 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer transition-colors"
              title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
              aria-label="Âm thanh"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onFocusApparatus('overview')}
              className="p-1.5 rounded-lg border border-slate-600/70 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer transition-colors"
              title="Đưa góc nhìn về toàn cảnh (phím R)"
              aria-label="Toàn cảnh"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Tab Controls */}
        <div className="px-3.5 py-2.5 min-h-[60px] flex items-center">
          {tab === 'stations' && (
            <div className="flex flex-col gap-2 w-full">
              {/* Row 1: One-click apparatus placement + scale buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {STATION_BUTTONS.map((btn) => {
                    const active = station === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => {
                          if (btn.id === 'tray') {
                            onChangeStation('tray');
                          }
                          onFocusApparatus(btn.focus);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                          active
                            ? 'bg-slate-100 text-slate-900 border-white'
                            : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {btn.id === 'tray' ? 'Nhấc ra (Khay)' : btn.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onTare}
                    disabled={!scalePowered}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                      !scalePowered
                        ? 'bg-slate-800/40 border-slate-700/50 text-slate-500 cursor-not-allowed'
                        : isTared
                        ? 'bg-sky-600/30 border-sky-400 text-sky-200 cursor-pointer'
                        : 'bg-slate-800/80 border-slate-600/80 text-slate-200 hover:bg-slate-700 cursor-pointer'
                    }`}
                  >
                    {isTared ? 'Xóa bì' : 'Trừ bì (T)'}
                  </button>
                  <button
                    type="button"
                    onClick={onCycleUnit}
                    disabled={!scalePowered}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium font-mono-num whitespace-nowrap shrink-0 border transition-colors ${
                      !scalePowered
                        ? 'bg-slate-800/40 border-slate-700/50 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-800/80 border-slate-600/80 text-slate-200 hover:bg-slate-700 cursor-pointer'
                    }`}
                  >
                    Đơn vị: {scaleUnit}
                  </button>
                  <button
                    type="button"
                    onClick={onTogglePower}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      scalePowered
                        ? 'bg-emerald-600/20 border-emerald-500/60 text-emerald-200'
                        : 'bg-rose-600/25 border-rose-400/70 text-rose-100 hover:bg-rose-600/35'
                    }`}
                  >
                    {scalePowered ? 'Tắt cân' : 'Bật cân'}
                  </button>
                </div>
              </div>

              {/* Row 2: Always-visible quick swap between all 6 specimens */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1.5 border-t border-slate-700/60">
                <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 mr-1">
                  Đổi mẫu nhanh:
                </span>
                {SPECIMENS.map((spec) => {
                  const active = selectedSpecimen === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => onSelectSpecimen(spec.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-600 border-sky-400 text-white font-semibold'
                          : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/25"
                        style={{ backgroundColor: spec.swatch }}
                      />
                      <span>{spec.name}</span>
                    </button>
                  );
                })}
                <span className="hidden lg:inline text-[11px] text-slate-400 ml-auto whitespace-nowrap shrink-0">
                  Kéo-thả vật mẫu từ khay lên dụng cụ để đo
                </span>
              </div>
            </div>
          )}

          {tab === 'specimens' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full">
              {SPECIMENS.map((spec) => {
                const active = selectedSpecimen === spec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => onSelectSpecimen(spec.id)}
                    className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border text-left whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-100 text-slate-900 border-white'
                        : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/20"
                      style={{ backgroundColor: spec.swatch }}
                    />
                    <span className="flex flex-col leading-tight">
                      <span className="text-xs font-semibold">{spec.name}</span>
                      <span
                        className={`text-[11px] font-mono-num ${
                          active ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        {spec.massG.toFixed(1)} g · {spec.density.toFixed(2)} g/cm³
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'liquid' && (
            <div className="flex flex-col gap-2 w-full">
              <div className="flex flex-wrap items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {LIQUIDS.map((l) => {
                    const active = liquid === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onChangeLiquid(l.id)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                          active
                            ? 'bg-slate-100 text-slate-900 border-white'
                            : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: l.swatch }}
                        />
                        <span>{l.name}</span>
                        <span className={`font-mono-num text-[11px] ${active ? 'text-slate-600' : 'text-slate-400'}`}>
                          {l.density.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="whitespace-nowrap">Mực nước</span>
                    <input
                      type="range"
                      min={80}
                      max={180}
                      step={5}
                      value={baseVolumeMl}
                      onChange={(e) => onChangeVolume(Number(e.target.value))}
                      className="lab-slider w-20"
                    />
                    <span className="font-mono-num text-sky-300 w-12 text-right">{baseVolumeMl} mL</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="whitespace-nowrap">Nhiệt độ</span>
                    <input
                      type="range"
                      min={10}
                      max={95}
                      step={1}
                      value={temperatureC}
                      onChange={(e) => onChangeTemp(Number(e.target.value))}
                      className="lab-slider w-20"
                    />
                    <span className="font-mono-num text-rose-300 w-9 text-right">{temperatureC}°C</span>
                  </label>

                  <button
                    type="button"
                    onClick={onToggleLamp}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      lampOn
                        ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                        : 'bg-slate-800/80 border-slate-600/80 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{lampOn ? 'Tắt đèn cồn' : 'Châm đèn cồn'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-slate-700/60 text-xs">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-slate-300">
                    <span className="whitespace-nowrap">Gió / Không khí</span>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.1}
                      value={windMps}
                      onChange={(e) => onChangeWind(Number(e.target.value))}
                      className="lab-slider w-24"
                    />
                    <span className="font-mono-num text-amber-300 w-16 text-right">{windMps.toFixed(1)} m/s</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {windMps < 0.1
                      ? 'Phòng kín (chỉ có lực đẩy nổi không khí)'
                      : windMps < 1.0
                      ? 'Thông gió nhẹ (dao động nhỏ)'
                      : windMps < 2.0
                      ? 'Quạt trần / gió vừa (cân dao động)'
                      : 'Gió lùa mạnh (sai số cao)'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {[
                    { label: 'Chắn gió', val: 0 },
                    { label: 'Phòng thường', val: 0.4 },
                    { label: 'Mở cửa sổ', val: 2.2 }
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => onChangeWind(p.val)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] cursor-pointer whitespace-nowrap transition-colors ${
                        Math.abs(windMps - p.val) < 0.06
                          ? 'bg-sky-600 border-sky-400 text-white font-medium'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'camera' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full">
              {APPARATUS_LIST.map((app) => {
                const active = focusedApparatus === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onFocusApparatus(app.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      active
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {app.id === 'overview'
                      ? 'Toàn cảnh'
                      : app.name.replace(' độ chính xác', '').replace(' 250 mL', '').replace(' (0–5 N)', '').replace(' & Thước thép', '').replace(' & Cốc hứng', '').replace(' & Giá đỡ', '').replace(' thí nghiệm', '').replace(' & Phụ kiện bàn', '')}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
