import { StatusResult } from '../../types';
import { fmt, fmtPct, PROTECTION_LABELS, COMPLEXITY_LABELS, PROTECTION_COLORS, COMPLEXITY_COLORS } from '../../lib/formatters';

interface Props {
  results: StatusResult[];
  bestStatus: string;
}

export default function ComparisonBars({ results, bestStatus }: Props) {
  const sorted = [...results].sort((a, b) => b.netMonthly - a.netMonthly);
  const maxNet = sorted[0]?.netMonthly || 1;

  return (
    <div className="space-y-3">
      {sorted.map((r) => {
        const isBest = r.status === bestStatus;
        const width = Math.max(2, (r.netMonthly / maxNet) * 100);

        return (
          <div
            key={r.status}
            className={`rounded-lg p-3 transition-all ${isBest ? 'bg-green-50 border-2 border-green-300 ring-1 ring-green-200' : 'bg-white border border-gray-200'}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {isBest && <span className="text-green-600 text-sm font-bold">★</span>}
                <span className={`text-sm font-semibold ${isBest ? 'text-green-800' : 'text-gray-800'}`}>
                  {r.statusLabel}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className={`font-bold ${isBest ? 'text-green-700' : 'text-gray-900'}`}>
                  {fmt(r.netMonthly)}/mois
                </span>
                <span className="text-gray-400 text-xs">{fmtPct(r.globalChargeRate)} charges</span>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${isBest ? 'bg-green-500' : 'bg-blue-400'}`}
                style={{ width: `${width}%` }}
              />
            </div>
            <div className="flex gap-2 mt-2">
              <span className={`text-xs px-2 py-0.5 rounded-full ${PROTECTION_COLORS[r.socialProtectionLevel]}`}>
                Protection {PROTECTION_LABELS[r.socialProtectionLevel].toLowerCase()}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${COMPLEXITY_COLORS[r.adminComplexity]}`}>
                {COMPLEXITY_LABELS[r.adminComplexity]}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
