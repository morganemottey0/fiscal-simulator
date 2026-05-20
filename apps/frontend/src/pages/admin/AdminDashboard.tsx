import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { AdminStats } from '../../types';
import { fmt, STATUS_LABELS, fmtDate } from '../../lib/formatters';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.stats().then(setStats).finally(() => setLoading(false));
  }, []);

  const adminLinks = [
    { to: '/admin/users', label: 'Utilisateurs', icon: '👥' },
    { to: '/admin/simulations', label: 'Simulations', icon: '📊' },
    { to: '/admin/presets', label: 'Presets', icon: '📌' },
  ];

  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">Chargement...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord Admin</h1>
          <p className="text-gray-500 text-sm mt-1">Vue globale de la plateforme</p>
        </div>
        <div className="flex gap-2">
          {adminLinks.map((l) => (
            <Link key={l.to} to={l.to} className="btn-secondary text-sm">
              {l.icon} {l.label}
            </Link>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Utilisateurs', value: stats?.totalUsers?.toLocaleString('fr-FR') || '0', icon: '👥', color: 'blue' },
          { label: 'Simulations', value: stats?.totalSimulations?.toLocaleString('fr-FR') || '0', icon: '📊', color: 'green' },
          { label: 'Statut le plus simulé', value: STATUS_LABELS[stats?.mostUsedStatus || ''] || stats?.mostUsedStatus || 'N/A', icon: '🏆', color: 'yellow' },
          { label: 'Net moyen/mois', value: fmt(stats?.avgNetMonthly || 0), icon: '💶', color: 'purple' },
        ].map((kpi) => (
          <div key={kpi.label} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">{kpi.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{kpi.value}</p>
              </div>
              <span className="text-3xl">{kpi.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Chart simulations/day */}
      {stats?.simulationsPerDay && stats.simulationsPerDay.length > 0 && (
        <div className="card mb-8">
          <h3 className="font-semibold text-gray-900 mb-4">Simulations par jour (30 derniers jours)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats.simulationsPerDay}>
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip labelFormatter={(d) => `Date: ${d}`} formatter={(v: number) => [v, 'Simulations']} />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quick links */}
      <div className="grid sm:grid-cols-3 gap-4">
        {adminLinks.map((l) => (
          <Link key={l.to} to={l.to} className="card hover:shadow-md transition-shadow text-center group">
            <div className="text-4xl mb-2">{l.icon}</div>
            <div className="font-medium text-gray-900 group-hover:text-blue-600">{l.label}</div>
            <div className="text-sm text-gray-400 mt-1">Gérer →</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
