import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { simulationsApi } from '../lib/api';
import { Simulation } from '../types';
import { fmt, fmtDate, STATUS_LABELS } from '../lib/formatters';
import { useSimulationStore } from '../stores/simulationStore';

interface SimulationItem extends Simulation {
  _count?: { simulations: number };
}

export default function HistoryPage() {
  const [simulations, setSimulations] = useState<SimulationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [pdfLoading, setPdfLoading] = useState<string | null>(null);
  const { setInputs, setCurrentSimulationId } = useSimulationStore();

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const data = await simulationsApi.list(p);
      setSimulations(data.simulations);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page]);

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette simulation ?')) return;
    await simulationsApi.delete(id);
    load(page);
  };

  const handleRename = async (id: string) => {
    await simulationsApi.update(id, { name: newName });
    setRenamingId(null);
    load(page);
  };

  const handlePdf = async (id: string, name: string) => {
    setPdfLoading(id);
    try {
      await simulationsApi.downloadPdf(id, `simulation-${name}-${new Date().toISOString().split('T')[0]}.pdf`);
    } finally {
      setPdfLoading(null);
    }
  };

  const handleLoad = (sim: SimulationItem) => {
    setInputs({ ...sim.inputs as any, name: sim.name });
    setCurrentSimulationId(sim.id);
  };

  if (loading && simulations.length === 0) {
    return <div className="flex items-center justify-center h-64 text-gray-400">Chargement...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes simulations</h1>
          <p className="text-gray-500 text-sm mt-1">{total} simulation{total > 1 ? 's' : ''} sauvegardée{total > 1 ? 's' : ''}</p>
        </div>
        <Link to="/app" className="btn-primary">Nouvelle simulation</Link>
      </div>

      {simulations.length === 0 ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📊</div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Aucune simulation sauvegardée</h3>
          <p className="text-gray-400 text-sm mb-6">Lancez votre première simulation et sauvegardez-la pour la retrouver ici.</p>
          <Link to="/app" className="btn-primary">Commencer</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {simulations.map((sim) => (
            <div key={sim.id} className="card hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  {renamingId === sim.id ? (
                    <div className="flex gap-2">
                      <input
                        className="input text-sm py-1"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleRename(sim.id); if (e.key === 'Escape') setRenamingId(null); }}
                        autoFocus
                      />
                      <button onClick={() => handleRename(sim.id)} className="btn-primary text-xs py-1">OK</button>
                      <button onClick={() => setRenamingId(null)} className="btn-secondary text-xs py-1">Annuler</button>
                    </div>
                  ) : (
                    <h3 className="font-semibold text-gray-900">{sim.name}</h3>
                  )}
                  <div className="flex gap-3 mt-1 text-sm text-gray-500">
                    <span>{fmtDate(sim.createdAt)}</span>
                    <span>·</span>
                    <span className="text-green-600 font-medium">{STATUS_LABELS[sim.bestStatus] || sim.bestStatus}</span>
                    <span>·</span>
                    <span className="font-medium text-gray-700">{fmt(sim.netMonthly)}/mois</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/app/simulation/${sim.id}`}
                    className="text-xs text-blue-600 border border-blue-200 px-2 py-1 rounded hover:bg-blue-50"
                  >
                    Détail
                  </Link>
                  <Link
                    to="/app"
                    onClick={() => handleLoad(sim)}
                    className="text-xs text-gray-600 border border-gray-200 px-2 py-1 rounded hover:bg-gray-50"
                  >
                    Charger
                  </Link>
                  <button
                    onClick={() => { setRenamingId(sim.id); setNewName(sim.name); }}
                    className="text-xs text-gray-600 border border-gray-200 px-2 py-1 rounded hover:bg-gray-50"
                  >
                    Renommer
                  </button>
                  <button
                    onClick={() => handlePdf(sim.id, sim.name)}
                    disabled={pdfLoading === sim.id}
                    className="text-xs text-gray-600 border border-gray-200 px-2 py-1 rounded hover:bg-gray-50 disabled:opacity-50"
                  >
                    {pdfLoading === sim.id ? '...' : 'PDF'}
                  </button>
                  <button
                    onClick={() => handleDelete(sim.id)}
                    className="text-xs text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Pagination */}
          {total > 20 && (
            <div className="flex justify-center gap-2 pt-4">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-40">
                Précédent
              </button>
              <span className="text-gray-500 text-sm py-2">Page {page}</span>
              <button onClick={() => setPage((p) => p + 1)} disabled={simulations.length < 20} className="btn-secondary text-sm disabled:opacity-40">
                Suivant
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
