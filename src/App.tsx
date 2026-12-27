import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, Plus, X } from 'lucide-react';
import {
  APPARATUS_MAP,
  ApparatusId,
  LIQUID_MAP,
  LiquidId,
  MeasurementRecord,
  SPECIMENS,
  SPECIMEN_MAP,
  ScaleUnit,
  SpecimenId,
  StationId,
  computePhysics
} from './data/labCatalog';
import { OpenLabScene, LabSceneState } from './three/OpenLabScene';
import { labAudio } from './three/audio';
import { ControlDock } from './components/ControlDock';
import { DataTableModal } from './components/DataTableModal';

const STORAGE_KEY = 'openlab3d_records_v1';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<OpenLabScene | null>(null);

  const [selectedSpecimen, setSelectedSpecimen] = useState<SpecimenId>('copper');
  const [station, setStation] = useState<StationId>('scale');
  const [liquid, setLiquid] = useState<LiquidId>('water');
  const [baseVolumeMl, setBaseVolumeMl] = useState(120);
  const [temperatureC, setTemperatureC] = useState(25);
  const [windMps, setWindMps] = useState(0.4);
  const [lampOn, setLampOn] = useState(false);
  const [tareOffsetG, setTareOffsetG] = useState(0);
  const [scaleUnit, setScaleUnit] = useState<ScaleUnit>('g');
  const [scalePowered, setScalePowered] = useState(true);
  const [focusedApparatus, setFocusedApparatus] = useState<ApparatusId>('overview');
  const [exploded, setExploded] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showTable, setShowTable] = useState(false);
  const [showUpgradeNote, setShowUpgradeNote] = useState(false);

  const [records, setRecords] = useState<MeasurementRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MeasurementRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // ignore storage errors
    }
  }, [records]);

  const spec = SPECIMEN_MAP[selectedSpecimen];
  const liq = LIQUID_MAP[liquid];
  const physics = useMemo(
    () => computePhysics(spec, liq, baseVolumeMl, temperatureC, windMps),
    [spec, liq, baseVolumeMl, temperatureC, windMps]
  );

  // Sync audio enabled flag
  useEffect(() => {
    labAudio.enabled = soundOn;
  }, [soundOn]);

  const handleScaleButton = useCallback(
    (action: 'tare' | 'unit' | 'power') => {
      if (action === 'tare') {
        setTareOffsetG((prev) => {
          if (Math.abs(prev) > 0.01) return 0;
          return station === 'scale' ? spec.massG : 0;
        });
      } else if (action === 'unit') {
        setScaleUnit((prev) => (prev === 'g' ? 'kg' : prev === 'kg' ? 'oz' : 'g'));
      } else if (action === 'power') {
        setScalePowered((prev) => !prev);
      }
    },
    [spec.massG, station]
  );

  const handleSelectSpecimen = useCallback((id: SpecimenId) => {
    setSelectedSpecimen((prev) => {
      if (prev !== id) {
        setTareOffsetG(0);
      }
      return id;
    });
  }, []);

  // Stable refs for 3D scene callbacks so canvas never remounts
  const callbacksRef = useRef({
    onSelectSpecimen: handleSelectSpecimen,
    onChangeStation: (nextStation: StationId) => {
      setStation(nextStation);
    },
    onFocusApparatus: (id: ApparatusId) => {
      setFocusedApparatus(id);
      if (id !== 'overview') {
        setShowUpgradeNote(true);
      } else {
        setShowUpgradeNote(false);
      }
    },
    onScaleButton: handleScaleButton
  });
  callbacksRef.current.onSelectSpecimen = handleSelectSpecimen;
  callbacksRef.current.onScaleButton = handleScaleButton;

  // Mount Three.js scene exactly once
  useEffect(() => {
    if (!mountRef.current) return;
    const initial: LabSceneState = {
      selectedSpecimen: 'copper',
      station: 'scale',
      liquid: 'water',
      baseVolumeMl: 120,
      temperatureC: 25,
      windMps: 0.4,
      lampOn: false,
      tareOffsetG: 0,
      scaleUnit: 'g',
      scalePowered: true,
      exploded: false,
      focusedApparatus: 'overview'
    };
    const instance = new OpenLabScene(mountRef.current, initial, {
      onSelectSpecimen: (id) => callbacksRef.current.onSelectSpecimen(id),
      onChangeStation: (s) => callbacksRef.current.onChangeStation(s),
      onFocusApparatus: (id) => callbacksRef.current.onFocusApparatus(id),
      onScaleButton: (action) => callbacksRef.current.onScaleButton(action)
    });
    sceneRef.current = instance;

    return () => {
      instance.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Push React state updates to Three.js scene seamlessly
  useEffect(() => {
    sceneRef.current?.updateState({
      selectedSpecimen,
      station,
      liquid,
      baseVolumeMl,
      temperatureC,
      windMps,
      lampOn,
      tareOffsetG,
      scaleUnit,
      scalePowered,
      exploded,
      focusedApparatus
    });
  }, [
    selectedSpecimen,
    station,
    liquid,
    baseVolumeMl,
    temperatureC,
    windMps,
    lampOn,
    tareOffsetG,
    scaleUnit,
    scalePowered,
    exploded,
    focusedApparatus
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'h') setDockCollapsed((v) => !v);
      else if (k === 'r') {
        setFocusedApparatus('overview');
        setShowUpgradeNote(false);
        sceneRef.current?.focusCameraOn('overview');
      } else if (k === 't') {
        handleScaleButton('tare');
      } else if (k >= '1' && k <= '6') {
        const s = SPECIMENS[Number(k) - 1];
        if (s) setSelectedSpecimen(s.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleScaleButton]);

  const handleRecordMeasurement = () => {
    labAudio.playClick();
    const live = sceneRef.current?.getLiveMeasurementSnapshot();
    const massG = live?.massG ?? physics.apparentMassG;
    const volumeMl = live?.volumeMl ?? physics.displacedMl;
    const weightN = live?.weightN ?? physics.weightN;
    // For floating objects, displaced volume is only the submerged portion; estimate full solid volume from submerged fraction.
    const measuredSolidVolCm3 = physics.floats
      ? volumeMl / Math.max(0.05, physics.submergedFraction)
      : volumeMl;
    const dCalc = measuredSolidVolCm3 > 0 ? massG / measuredSolidVolCm3 : 0;
    const err = spec.density > 0 ? Math.abs((dCalc - spec.density) / spec.density) * 100 : 0;
    const rec: MeasurementRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      specimenName: spec.name,
      symbol: spec.symbol,
      liquidName: liq.name,
      massG,
      volumeMl,
      densityCalc: dCalc,
      densityStd: spec.density,
      errorPct: err,
      weightN,
      buoyancyN: physics.buoyancyN,
      floats: physics.floats,
      windMps,
      temperatureC,
      driftG: live?.driftG ?? 0
    };
    sceneRef.current?.advanceMeasurementTrial(spec.massG);
    setRecords((prev) => [rec, ...prev]);
    setShowTable(true);
  };

  const handleFocusApparatus = (id: ApparatusId) => {
    setFocusedApparatus(id);
    setShowUpgradeNote(id !== 'overview');
    sceneRef.current?.focusCameraOn(id);
  };

  const activeApparatusInfo = APPARATUS_MAP[focusedApparatus];

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#dce5ef]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Top Bar (clean 3-zone layout, zero pill clutter, zero backdrop-filter) */}
      <header
        className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-6 px-5 py-2.5 border-b border-slate-900/10"
        style={{ backgroundColor: 'rgba(241, 245, 249, 0.90)' }}
      >
        <div className="flex items-baseline gap-3 min-w-0 shrink-0">
          <h1 className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            OpenLab 3D
          </h1>
          <span className="hidden lg:inline text-xs text-slate-500 whitespace-nowrap shrink-0">
            Phòng thí nghiệm Khoa học Tự nhiên
          </span>
        </div>

        {/* Clean unboxed live physical readout */}
        <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-700 whitespace-nowrap overflow-hidden truncate">
          <span className="font-semibold text-slate-900">{spec.name}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">m = {spec.massG.toFixed(1)} g</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">V = {spec.volumeCm3.toFixed(1)} cm³</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">D = {spec.density.toFixed(2)} g/cm³</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">P = {physics.weightN.toFixed(2)} N</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">{temperatureC}°C</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono-num">Gió {windMps.toFixed(1)} m/s</span>
          <span aria-hidden="true" className="hidden xl:inline text-slate-400">·</span>
          <span className="hidden xl:inline text-slate-600">{physics.floats ? `Nổi trong ${liq.name}` : `Chìm trong ${liq.name}`}</span>
        </div>

        {/* Compact primary actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRecordMeasurement}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ghi số liệu</span>
          </button>
          <button
            type="button"
            onClick={() => setShowTable(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Bảng ({records.length})</span>
          </button>
        </div>
      </header>

      {/* Quiet bottom-left upgrade note (only shown when inspecting a specific item, clear of center) */}
      {showUpgradeNote && !dockCollapsed && focusedApparatus !== 'overview' && (
        <div
          className="fixed z-10 left-4 max-w-sm rounded-lg border border-slate-600/40 px-3.5 py-2.5 text-slate-100 shadow-lg"
          style={{
            bottom: '132px',
            backgroundColor: 'rgba(15, 23, 42, 0.88)'
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white">{activeApparatusInfo.name}</div>
              <div className="text-[11px] text-slate-300">{activeApparatusInfo.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={() => setShowUpgradeNote(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Đóng ghi chú"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-200 leading-snug list-disc pl-3.5">
            {activeApparatusInfo.upgrades.map((u, idx) => (
              <li key={idx}>{u}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Sleek Collapsible Bottom Control Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((v) => !v)}
        selectedSpecimen={selectedSpecimen}
        onSelectSpecimen={handleSelectSpecimen}
        station={station}
        onChangeStation={setStation}
        liquid={liquid}
        onChangeLiquid={setLiquid}
        baseVolumeMl={baseVolumeMl}
        onChangeVolume={setBaseVolumeMl}
        temperatureC={temperatureC}
        onChangeTemp={setTemperatureC}
        windMps={windMps}
        onChangeWind={setWindMps}
        lampOn={lampOn}
        onToggleLamp={() => setLampOn((v) => !v)}
        scaleUnit={scaleUnit}
        onCycleUnit={() => handleScaleButton('unit')}
        onTare={() => handleScaleButton('tare')}
        isTared={Math.abs(tareOffsetG) > 0.01}
        scalePowered={scalePowered}
        onTogglePower={() => handleScaleButton('power')}
        focusedApparatus={focusedApparatus}
        onFocusApparatus={handleFocusApparatus}
        exploded={exploded}
        onToggleExploded={() => setExploded((v) => !v)}
        soundOn={soundOn}
        onToggleSound={() => setSoundOn((v) => !v)}
      />

      {/* Recorded Experiment Measurements Modal */}
      <DataTableModal
        open={showTable}
        onClose={() => setShowTable(false)}
        records={records}
        onClear={() => setRecords([])}
      />
    </div>
  );
}
