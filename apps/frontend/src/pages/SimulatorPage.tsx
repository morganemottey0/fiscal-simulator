import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulationStore } from '../stores/simulationStore';
import { simulationsApi } from '../lib/api';
import SimulatorInputs from '../components/simulation/SimulatorInputs';
import ComparisonBars from '../components/simulation/ComparisonBars';
import ResultsTable from '../components/simulation/ResultsTable';
import SaveModal from '../components/simulation/SaveModal';
import PresetsModal from '../components/simulation/PresetsModal';
import { fmt } from '../lib/formatters';

export default function SimulatorPage() {
  const { results, currentSimulationId, setCurrentSimulationId } = useSimulationStore();
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const navigate = useNavigate();

  const bestResult = results.reduce(
    (prev, curr) => (curr.netMonthly > prev.netMonthly ? curr : prev),
    results[0],
  );

  const handleSaved = (id: string) => {
    setCurrentSimulationId(id);
    setShowSaveModal(false);
  };

  const handleDownloadPdf = async () => {
    if (!currentSimulationId) return;
    setPdfLoading(true);
    try {
      await simulationsApi.downloadPdf(
        currentSimulationId,
        `simulation-${currentSimulationId}-${new Date().toISOString().split('T')[0]}.pdf`,
      );
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem-2rem)] overflow-hidden">
      {/* Sidebar inputs */}
      <div className="w-72 lg:w-80 flex-shrink-0 border-r border-gray-200 bg-white overflow-y-auto">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Paramètres</h2>
          <button
            onClick={() => setShowPresetsModal(true)}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium border border-blue-200 px-2 py-1 rounded"
          >
            Profils types
          </button>
        </div>
        <div className="p-4">
          <SimulatorInputs />
        </div>
      </div>

      {/* Main results area */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        <div className="p-6 max-w-4xl mx-auto space-y-6">
          {/* Best result hero */}
          {bestResult && (
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 text-white shadow-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-green-100 text-sm font-medium mb-1">Statut le plus avantageux</div>
                  <div className="text-2xl font-bold">{bestResult.statusLabel}</div>
                  <div className="text-4xl font-black mt-1">{fmt(bestResult.netMonthly)}<span className="text-xl font-normal text-green-200">/mois</span></div>
                  <div className="text-green-100 text-sm mt-1">
                    {fmt(bestResult.netAnnual)}/an — {(bestResult.globalChargeRate * 100).toFixed(1)}% de charges global
                  </div>
                </div>
                <div className="flex flex-col gap-2 sm:items-end">
                  <button
                    onClick={() => setShowSaveModal(true)}
                    className="bg-white text-green-700 px-4 py-2 rounded-lg font-medium text-sm hover:bg-green-50 transition-colors"
                  >
                    Sauvegarder
                  </button>
                  {currentSimulationId && (
                    <button
                      onClick={handleDownloadPdf}
                      disabled={pdfLoading}
                      className="bg-green-700 text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-green-800 transition-colors disabled:opacity-50"
                    >
                      {pdfLoading ? 'Génération...' : 'Télécharger PDF'}
                    </button>
                  )}
                  {currentSimulationId && (
                    <button
                      onClick={() => navigate(`/app/simulation/${currentSimulationId}`)}
                      className="text-green-200 text-sm hover:text-white"
                    >
                      Voir le détail →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Comparison bars */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Comparaison des statuts</h3>
            <ComparisonBars results={results} bestStatus={bestResult?.status || ''} />
          </div>

          {/* Results table */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Tableau récapitulatif</h3>
            <ResultsTable results={results} bestStatus={bestResult?.status || ''} />
          </div>

          {/* Detail of best */}
          {bestResult && (
            <div className="card border-green-200 bg-green-50">
              <h3 className="font-semibold text-gray-900 mb-4">
                Détail — {bestResult.statusLabel}
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { label: 'CA / Revenu brut', value: fmt(bestResult.grossRevenue), color: 'text-gray-900' },
                  { label: 'Charges sociales', value: `-${fmt(bestResult.socialCharges)}`, color: 'text-red-600' },
                  { label: 'Revenu imposable', value: fmt(bestResult.taxableIncome), color: 'text-gray-700' },
                  { label: 'Impôt (IR + IS + flat tax)', value: `-${fmt(bestResult.incomeTax)}`, color: 'text-red-600' },
                  { label: 'Net annuel', value: fmt(bestResult.netAnnual), color: 'text-green-700 font-bold' },
                  { label: 'Net mensuel', value: fmt(bestResult.netMonthly), color: 'text-green-700 font-bold text-lg' },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between items-center py-1.5 border-b border-green-100 last:border-0">
                    <span className="text-gray-600 text-sm">{row.label}</span>
                    <span className={`text-sm ${row.color}`}>{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {showSaveModal && (
        <SaveModal onClose={() => setShowSaveModal(false)} onSaved={handleSaved} />
      )}
      {showPresetsModal && (
        <PresetsModal onClose={() => setShowPresetsModal(false)} />
      )}
    </div>
  );
}
