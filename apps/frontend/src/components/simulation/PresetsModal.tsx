import { useState, useEffect } from 'react';
import { presetsApi } from '../../lib/api';
import { useSimulationStore } from '../../stores/simulationStore';
import { Preset } from '../../types';
import { fmt } from '../../lib/formatters';

interface Props {
  onClose: () => void;
}

export default function PresetsModal({ onClose }: Props) {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [loading, setLoading] = useState(true);
  const { setInputs } = useSimulationStore();

  useEffect(() => {
    presetsApi.list().then(setPresets).finally(() => setLoading(false));
  }, []);

  const loadPreset = (preset: Preset) => {
    setInputs({ ...preset.inputs, name: preset.name });
    onClose();
  };

  const activityLabel = { ACHAT_REVENTE: 'Achat-Revente', SERVICE_BIC: 'Services BIC', SERVICE_BNC: 'Services BNC' };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-gray-900">Charger un profil type</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Chargement...</div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {presets.map((p) => (
              <button
                key={p.id}
                onClick={() => loadPreset(p)}
                className="w-full text-left p-4 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group"
              >
                <div className="font-medium text-gray-900 group-hover:text-blue-700">{p.name}</div>
                {p.description && <div className="text-gray-500 text-sm mt-0.5">{p.description}</div>}
                <div className="flex gap-3 mt-2 text-xs text-gray-400">
                  <span>{fmt(p.inputs.annualRevenue as number)}/an</span>
                  <span>{activityLabel[p.inputs.activityType as keyof typeof activityLabel]}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
