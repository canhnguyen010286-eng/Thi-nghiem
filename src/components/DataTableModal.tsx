import { Download, Trash2, X } from 'lucide-react';
import { MeasurementRecord } from '../data/labCatalog';

interface DataTableModalProps {
  open: boolean;
  onClose: () => void;
  records: MeasurementRecord[];
  onClear: () => void;
}

export function DataTableModal({ open, onClose, records, onClear }: DataTableModalProps) {
  if (!open) return null;

  const exportCsv = () => {
    const header = [
      'Thoi gian',
      'Mau vat',
      'Chat long',
      'm (g)',
      'V chim (mL)',
      'D do (g/cm3)',
      'D chuan (g/cm3)',
      'Sai so (%)',
      'P (N)',
      'Fa (N)',
      'Gio (m/s)',
      'Nhiet do (C)',
      'Trang thai'
    ];
    const rows = records.map((r) => [
      r.timestamp,
      r.specimenName,
      r.liquidName,
      r.massG.toFixed(1),
      r.volumeMl.toFixed(1),
      r.densityCalc.toFixed(2),
      r.densityStd.toFixed(2),
      r.errorPct.toFixed(2),
      r.weightN.toFixed(2),
      r.buoyancyN.toFixed(2),
      (r.windMps ?? 0).toFixed(1),
      (r.temperatureC ?? 25).toFixed(0),
      r.floats ? 'Noi' : 'Chim'
    ]);
    const csv = [header, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'openlab-3d-so-lieu.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.56)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-white">Bảng ghi số liệu thí nghiệm</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Bao gồm sai số tự nhiên: lực đẩy nổi không khí ρ<sub>kk</sub>(T), giãn nở nhiệt, dao động gió &amp; lệch trọng lượng ở lần đo thứ 3–4
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {records.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[58vh] overflow-auto">
          {records.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-slate-400">
              Chưa có phép đo nào được ghi lại. Hãy chọn mẫu vật, đặt lên dụng cụ và nhấn <strong className="text-slate-200">Ghi số liệu</strong>.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-800 text-slate-300 border-b border-slate-700">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Mẫu vật</th>
                  <th className="py-2.5 px-3 font-medium">Chất lỏng</th>
                  <th className="py-2.5 px-3 font-medium text-right">m (g)</th>
                  <th className="py-2.5 px-3 font-medium text-right">V<sub>chìm</sub> (mL)</th>
                  <th className="py-2.5 px-3 font-medium text-right">D đo (g/cm³)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Sai số (%)</th>
                  <th className="py-2.5 px-3 font-medium text-right">Gió / T°</th>
                  <th className="py-2.5 px-3 font-medium text-right">P (N)</th>
                  <th className="py-2.5 px-4 font-medium text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/50">
                    <td className="py-2.5 px-4 font-medium text-white whitespace-nowrap">
                      {r.specimenName} <span className="text-slate-400 font-mono-num">({r.symbol})</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">{r.liquidName}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-sky-300 whitespace-nowrap">
                      {r.massG.toFixed(1)}
                      {Math.abs(r.driftG ?? 0) >= 0.1 && (
                        <span className={`ml-1 text-[10px] ${(r.driftG ?? 0) > 0 ? 'text-amber-300' : 'text-rose-300'}`}>
                          ({(r.driftG ?? 0) > 0 ? '+' : ''}{(r.driftG ?? 0).toFixed(1)})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-cyan-300">{r.volumeMl.toFixed(1)}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-white">{r.densityCalc.toFixed(2)}</td>
                    <td className={`py-2.5 px-3 text-right font-mono-num ${r.errorPct > 2.5 ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {r.errorPct.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-300 whitespace-nowrap">
                      {(r.windMps ?? 0).toFixed(1)} m/s · {r.temperatureC ?? 25}°C
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-amber-200">{r.weightN.toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap text-slate-200">
                      {r.floats ? 'Nổi' : 'Chìm'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
