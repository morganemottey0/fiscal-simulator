import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { fmt, fmtDate, STATUS_LABELS } from '../../lib/formatters';

interface SimRow {
  id: string;
  name: string;
  bestStatus: string;
  netMonthly: number;
  createdAt: string;
  user: { id: string; email: string; firstName: string; lastName: string };
}

export default function AdminSimulations() {
  const [simulations, setSimulations] = useState<SimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setLoading(true);
    adminApi.simulations(page).then((data) => {
      setSimulations(data.simulations);
      setTotal(data.total);
    }).finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin" className="text-gray-400 hover:text-gray-600 text-sm">← Admin</Link>
        <h1 className="text-2xl font-bold text-gray-900">Toutes les simulations</h1>
        <span className="text-gray-400 text-sm">({total})</span>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Nom</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Utilisateur</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Statut optimal</th>
                <th className="text-right py-3 px-4 font-medium text-gray-500">Net mensuel</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">Chargement...</td></tr>
              ) : simulations.map((sim) => (
                <tr key={sim.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium text-gray-900">{sim.name}</td>
                  <td className="py-3 px-4">
                    <div className="text-gray-700">{sim.user.firstName} {sim.user.lastName}</div>
                    <div className="text-gray-400 text-xs">{sim.user.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                      {STATUS_LABELS[sim.bestStatus] || sim.bestStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-gray-900">{fmt(sim.netMonthly)}</td>
                  <td className="py-3 px-4 text-gray-400 text-xs">{fmtDate(sim.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {total > 20 && (
        <div className="flex justify-center gap-2 pt-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-40">Précédent</button>
          <span className="text-gray-500 text-sm py-2">Page {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={simulations.length < 20} className="btn-secondary text-sm disabled:opacity-40">Suivant</button>
        </div>
      )}
    </div>
  );
}
