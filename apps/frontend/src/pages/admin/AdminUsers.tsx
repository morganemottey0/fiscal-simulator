import { useState, useEffect, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../lib/api';
import { fmtDate } from '../../lib/formatters';

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  _count?: { simulations: number };
}

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const load = async (p = 1, s = search) => {
    setLoading(true);
    try {
      const data = await adminApi.users(p, 20, s || undefined);
      setUsers(data.users);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(page); }, [page, search]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleRoleChange = async (id: string, role: 'USER' | 'ADMIN') => {
    if (!confirm(`Changer le rôle en ${role} ?`)) return;
    await adminApi.changeRole(id, role);
    load(page);
  };

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Supprimer le compte ${email} ? Cette action est irréversible.`)) return;
    await adminApi.deleteUser(id);
    load(page);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin" className="text-gray-400 hover:text-gray-600 text-sm">← Admin</Link>
        <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
        <span className="text-gray-400 text-sm">({total})</span>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <input
          className="input max-w-xs"
          placeholder="Rechercher par email ou nom..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn-primary">Rechercher</button>
        {search && (
          <button type="button" onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }} className="btn-secondary">
            Effacer
          </button>
        )}
      </form>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Utilisateur</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Rôle</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Simulations</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Créé le</th>
                <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">Chargement...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">Aucun utilisateur trouvé</td></tr>
              ) : users.map((user) => (
                <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900">{user.firstName} {user.lastName}</div>
                    <div className="text-gray-400 text-xs">{user.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{user._count?.simulations || 0}</td>
                  <td className="py-3 px-4 text-gray-400 text-xs">{fmtDate(user.createdAt)}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleRoleChange(user.id, user.role === 'ADMIN' ? 'USER' : 'ADMIN')}
                        className="text-xs text-blue-600 border border-blue-200 px-2 py-1 rounded hover:bg-blue-50"
                      >
                        {user.role === 'ADMIN' ? '→ USER' : '→ ADMIN'}
                      </button>
                      <button
                        onClick={() => handleDelete(user.id, user.email)}
                        className="text-xs text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {total > 20 && (
        <div className="flex justify-center gap-2 pt-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm disabled:opacity-40">Précédent</button>
          <span className="text-gray-500 text-sm py-2">Page {page} / {Math.ceil(total / 20)}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={users.length < 20} className="btn-secondary text-sm disabled:opacity-40">Suivant</button>
        </div>
      )}
    </div>
  );
}
