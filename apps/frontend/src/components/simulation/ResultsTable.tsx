import { StatusResult } from '../../types';
import { fmt, fmtPct, PROTECTION_LABELS, COMPLEXITY_LABELS } from '../../lib/formatters';

interface Props {
  results: StatusResult[];
  bestStatus: string;
}

export default function ResultsTable({ results, bestStatus }: Props) {
  const sorted = [...results].sort((a, b) => b.netMonthly - a.netMonthly);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 px-3 text-gray-500 font-medium">Statut</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium">Charges sociales</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium">Impôt</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium">Net annuel</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium">Net mensuel</th>
            <th className="text-right py-2 px-3 text-gray-500 font-medium">Taux global</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const isBest = r.status === bestStatus;
            return (
              <tr
                key={r.status}
                className={`border-b border-gray-100 transition-colors ${isBest ? 'bg-green-50' : 'hover:bg-gray-50'}`}
              >
                <td className="py-3 px-3">
                  <div className="flex items-center gap-1.5">
                    {isBest && <span className="text-green-600 text-xs">★</span>}
                    <span className={`font-medium ${isBest ? 'text-green-800' : 'text-gray-900'}`}>
                      {r.statusLabel}
                    </span>
                  </div>
                </td>
                <td className="text-right py-3 px-3 text-gray-600">{fmt(r.socialCharges)}</td>
                <td className="text-right py-3 px-3 text-gray-600">{fmt(r.incomeTax)}</td>
                <td className="text-right py-3 px-3 text-gray-800 font-medium">{fmt(r.netAnnual)}</td>
                <td className={`text-right py-3 px-3 font-bold ${isBest ? 'text-green-700' : 'text-gray-900'}`}>
                  {fmt(r.netMonthly)}
                </td>
                <td className="text-right py-3 px-3 text-gray-600">{fmtPct(r.globalChargeRate)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
