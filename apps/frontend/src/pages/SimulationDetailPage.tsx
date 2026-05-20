import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { simulationsApi } from '../lib/api';
import { Simulation, StatusResult } from '../types';
import { fmt, fmtPct, fmtDate, STATUS_LABELS, ACTIVITY_LABELS, MARITAL_LABELS, PROTECTION_LABELS, COMPLEXITY_LABELS, PROTECTION_COLORS, COMPLEXITY_COLORS } from '../lib/formatters';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function SimulationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    simulationsApi.get(id)
      .then(setSimulation)
      .catch(() => navigate('/app/history'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePdf = async () => {
    if (!simulation) return;
    setPdfLoading(true);
    try {
      await simulationsApi.downloadPdf(id!, `simulation-${simulation.name}-${new Date().toISOString().split('T')[0]}.pdf`);
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Chargement...</div>;
  if (!simulation) return null;

  const results = simulation.results as StatusResult[];
  const sortedResults = [...results].sort((a, b) => b.netMonthly - a.netMonthly);
  const best = results.find((r) => r.status === simulation.bestStatus);
  const inputs = simulation.inputs as any;

  const chartData = sortedResults.map((r) => ({
    name: r.statusLabel,
    net: Math.round(r.netMonthly),
    isBest: r.status === simulation.bestStatus,
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/app/history" className="text-gray-400 hover:text-gray-600 text-sm">← Historique</Link>
        <span className="text-gray-300">/</span>
        <h1 className="text-xl font-bold text-gray-900">{simulation.name}</h1>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="text-sm text-gray-500">Créée le {fmtDate(simulation.createdAt)}</div>
        <button onClick={handlePdf} disabled={pdfLoading} className="btn-secondary text-sm py-1.5 disabled:opacity-50">
          {pdfLoading ? 'Génération...' : 'Télécharger PDF'}
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="card">
          <div className="text-xs text-gray-500 mb-1">CA / Revenu brut</div>
          <div className="text-xl font-bold text-gray-900">{fmt(inputs.annualRevenue)}</div>
          <div className="text-xs text-gray-400 mt-1">{ACTIVITY_LABELS[inputs.activityType]}</div>
        </div>
        <div className="card bg-green-50 border-green-200">
          <div className="text-xs text-gray-500 mb-1">Statut optimal</div>
          <div className="text-xl font-bold text-green-700">{STATUS_LABELS[simulation.bestStatus]}</div>
          <div className="text-lg font-bold text-green-600 mt-1">{fmt(simulation.netMonthly)}/mois</div>
        </div>
        <div className="card">
          <div className="text-xs text-gray-500 mb-1">Foyer fiscal</div>
          <div className="font-semibold text-gray-900">{MARITAL_LABELS[inputs.maritalStatus]}</div>
          <div className="text-sm text-gray-500 mt-1">{inputs.children} enfant{inputs.children > 1 ? 's' : ''}</div>
        </div>
      </div>

      {/* Chart */}
      <div className="card mb-8">
        <h3 className="font-semibold text-gray-900 mb-4">Revenu net mensuel par statut</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 40 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" interval={0} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k€`} />
            <Tooltip formatter={(v: number) => [fmt(v), 'Net mensuel']} />
            <Bar dataKey="net" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={entry.isBest ? '#16a34a' : '#3b82f6'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Full table */}
      <div className="card mb-8">
        <h3 className="font-semibold text-gray-900 mb-4">Comparaison détaillée</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="text-left py-2 px-3 font-medium">Statut</th>
                <th className="text-right py-2 px-3 font-medium">Charges soc.</th>
                <th className="text-right py-2 px-3 font-medium">Impôt</th>
                <th className="text-right py-2 px-3 font-medium">Net annuel</th>
                <th className="text-right py-2 px-3 font-medium">Net mensuel</th>
                <th className="text-right py-2 px-3 font-medium">Taux</th>
                <th className="text-center py-2 px-3 font-medium">Protection</th>
                <th className="text-center py-2 px-3 font-medium">Admin</th>
              </tr>
            </thead>
            <tbody>
              {sortedResults.map((r) => {
                const isBest = r.status === simulation.bestStatus;
                return (
                  <tr key={r.status} className={`border-b border-gray-100 ${isBest ? 'bg-green-50' : ''}`}>
                    <td className="py-2 px-3">
                      <span className={`font-medium ${isBest ? 'text-green-800' : 'text-gray-900'}`}>
                        {isBest ? '★ ' : ''}{r.statusLabel}
                      </span>
                    </td>
                    <td className="text-right py-2 px-3 text-gray-600">{fmt(r.socialCharges)}</td>
                    <td className="text-right py-2 px-3 text-gray-600">{fmt(r.incomeTax)}</td>
                    <td className="text-right py-2 px-3">{fmt(r.netAnnual)}</td>
                    <td className={`text-right py-2 px-3 font-bold ${isBest ? 'text-green-700' : 'text-gray-900'}`}>{fmt(r.netMonthly)}</td>
                    <td className="text-right py-2 px-3 text-gray-500">{fmtPct(r.globalChargeRate)}</td>
                    <td className="text-center py-2 px-3">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${PROTECTION_COLORS[r.socialProtectionLevel]}`}>
                        {PROTECTION_LABELS[r.socialProtectionLevel]}
                      </span>
                    </td>
                    <td className="text-center py-2 px-3">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${COMPLEXITY_COLORS[r.adminComplexity]}`}>
                        {COMPLEXITY_LABELS[r.adminComplexity]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Best detail */}
      {best && (
        <div className="card border-green-200 bg-green-50">
          <h3 className="font-semibold text-gray-900 mb-4">Détail — {best.statusLabel}</h3>
          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
            {[
              ['CA / Revenu brut', fmt(best.grossRevenue)],
              ['Charges sociales', `-${fmt(best.socialCharges)}`],
              ['Revenu imposable', fmt(best.taxableIncome)],
              ['Impôt (IR + IS + flat tax)', `-${fmt(best.incomeTax)}`],
              ['Net annuel', fmt(best.netAnnual)],
              ['Net mensuel', fmt(best.netMonthly)],
              ['Taux d\'imposition effectif', fmtPct(best.effectiveTaxRate)],
              ['Taux de charges global', fmtPct(best.globalChargeRate)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b border-green-100 py-1.5">
                <span className="text-gray-600 text-sm">{label}</span>
                <span className="text-sm font-medium text-gray-900">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
