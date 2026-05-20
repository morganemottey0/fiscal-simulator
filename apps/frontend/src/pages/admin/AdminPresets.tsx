import { useState, useEffect, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, presetsApi } from '../../lib/api';
import { Preset } from '../../types';
import { fmt } from '../../lib/formatters';

const EMPTY_INPUTS = {
  annualRevenue: 80000,
  activityType: 'SERVICE_BNC',
  maritalStatus: 'SINGLE',
  children: 0,
  otherHouseholdIncome: 0,
  realExpenses: 5000,
  madelivCotisations: 0,
  desiredDividends: 0,
  portageManagementFee: 10,
  useLibératoire: false,
  taxYear: 2024,
};

export default function AdminPresets() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', description: '', inputs: EMPTY_INPUTS });
  const [saving, setSaving] = useState(false);

  const load = () => presetsApi.list().then(setPresets).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updatePreset(editingId, { ...form, isPublic: true });
      } else {
        await adminApi.createPreset({ ...form, isPublic: true });
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ name: '', description: '', inputs: EMPTY_INPUTS });
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (p: Preset) => {
    setForm({ name: p.name, description: p.description || '', inputs: p.inputs as any });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Supprimer le preset "${name}" ?`)) return;
    await adminApi.deletePreset(id);
    load();
  };

  const si = (key: string, val: any) => setForm((f) => ({ ...f, inputs: { ...f.inputs, [key]: val } }));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link to="/admin" className="text-gray-400 hover:text-gray-600 text-sm">← Admin</Link>
          <h1 className="text-2xl font-bold text-gray-900">Presets publics</h1>
        </div>
        <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: '', description: '', inputs: EMPTY_INPUTS }); }} className="btn-primary">
          + Nouveau preset
        </button>
      </div>

      {showForm && (
        <div className="card mb-6 border-blue-200">
          <h3 className="font-semibold text-gray-900 mb-4">{editingId ? 'Modifier le preset' : 'Nouveau preset'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Nom</label>
                <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required placeholder="Ex: Développeur 80k€" />
              </div>
              <div>
                <label className="label">Description</label>
                <input className="input" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Description courte" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="label">CA annuel (€)</label>
                <input type="number" className="input" value={form.inputs.annualRevenue} onChange={(e) => si('annualRevenue', Number(e.target.value))} />
              </div>
              <div>
                <label className="label">Type d'activité</label>
                <select className="input" value={form.inputs.activityType} onChange={(e) => si('activityType', e.target.value)}>
                  <option value="SERVICE_BNC">Services BNC</option>
                  <option value="SERVICE_BIC">Services BIC</option>
                  <option value="ACHAT_REVENTE">Achat-Revente</option>
                </select>
              </div>
              <div>
                <label className="label">Situation</label>
                <select className="input" value={form.inputs.maritalStatus} onChange={(e) => si('maritalStatus', e.target.value)}>
                  <option value="SINGLE">Célibataire</option>
                  <option value="MARRIED">Marié(e)</option>
                  <option value="PACS">Pacsé(e)</option>
                  <option value="DIVORCED">Divorcé(e)</option>
                </select>
              </div>
              <div>
                <label className="label">Enfants</label>
                <input type="number" className="input" value={form.inputs.children} onChange={(e) => si('children', Number(e.target.value))} min={0} max={6} />
              </div>
              <div>
                <label className="label">Charges réelles (€)</label>
                <input type="number" className="input" value={form.inputs.realExpenses} onChange={(e) => si('realExpenses', Number(e.target.value))} />
              </div>
              <div>
                <label className="label">Dividendes souhaités (€)</label>
                <input type="number" className="input" value={form.inputs.desiredDividends} onChange={(e) => si('desiredDividends', Number(e.target.value))} />
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Sauvegarde...' : editingId ? 'Modifier' : 'Créer'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-400">Chargement...</div>
      ) : (
        <div className="space-y-3">
          {presets.map((p) => (
            <div key={p.id} className="card flex items-center justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{p.name}</h3>
                {p.description && <p className="text-gray-500 text-sm">{p.description}</p>}
                <p className="text-xs text-gray-400 mt-1">{fmt((p.inputs as any).annualRevenue)}/an · {(p.inputs as any).activityType}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleEdit(p)} className="text-xs text-blue-600 border border-blue-200 px-2 py-1 rounded hover:bg-blue-50">Modifier</button>
                <button onClick={() => handleDelete(p.id, p.name)} className="text-xs text-red-600 border border-red-200 px-2 py-1 rounded hover:bg-red-50">Supprimer</button>
              </div>
            </div>
          ))}
          {presets.length === 0 && (
            <div className="card text-center py-8 text-gray-400">Aucun preset public. Créez-en un.</div>
          )}
        </div>
      )}
    </div>
  );
}
