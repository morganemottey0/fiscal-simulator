import { useState } from 'react';
import { simulationsApi } from '../../lib/api';
import { useSimulationStore } from '../../stores/simulationStore';

interface Props {
  onClose: () => void;
  onSaved: (id: string) => void;
}

export default function SaveModal({ onClose, onSaved }: Props) {
  const { inputs, results } = useSimulationStore();
  const [name, setName] = useState(inputs.name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!name.trim()) { setError('Donnez un nom à votre simulation'); return; }
    setLoading(true);
    try {
      const data = await simulationsApi.create({ ...inputs, name });
      onSaved(data.id);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  const best = results.reduce((p, c) => c.netMonthly > p.netMonthly ? c : p, results[0]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-1">Sauvegarder la simulation</h2>
        <p className="text-gray-500 text-sm mb-4">
          Statut optimal : <span className="font-medium text-green-700">{best?.statusLabel}</span>
        </p>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm px-3 py-2 rounded-lg mb-3">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="label">Nom de la simulation</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex: Freelance dev 2024"
            autoFocus
          />
        </div>

        <div className="flex gap-3 justify-end">
          <button onClick={onClose} className="btn-secondary">Annuler</button>
          <button onClick={handleSave} className="btn-primary" disabled={loading}>
            {loading ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
        </div>
      </div>
    </div>
  );
}
