import { useSimulationStore } from '../../stores/simulationStore';
import { SimulationInput, ActivityType, MaritalStatus } from '../../types';

interface InputGroupProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

function InputGroup({ label, children, className = '' }: InputGroupProps) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

interface NumberInputProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}

function NumberInput({ value, onChange, min = 0, max, suffix }: NumberInputProps) {
  return (
    <div className="relative">
      <input
        type="number"
        className="input pr-8"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
      />
      {suffix && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">{suffix}</span>
      )}
    </div>
  );
}

export default function SimulatorInputs() {
  const { inputs, setInput } = useSimulationStore();

  const si = <K extends keyof SimulationInput>(k: K) => (v: SimulationInput[K]) => setInput(k, v);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Revenu & activité</h3>
        <div className="space-y-3">
          <InputGroup label="CA HT / Salaire brut annuel">
            <NumberInput value={inputs.annualRevenue} onChange={si('annualRevenue')} suffix="€" />
          </InputGroup>
          <InputGroup label="Type d'activité">
            <select
              className="input"
              value={inputs.activityType}
              onChange={(e) => setInput('activityType', e.target.value as ActivityType)}
            >
              <option value="SERVICE_BNC">Services (BNC)</option>
              <option value="SERVICE_BIC">Services (BIC)</option>
              <option value="ACHAT_REVENTE">Achat-Revente</option>
            </select>
          </InputGroup>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Foyer fiscal</h3>
        <div className="space-y-3">
          <InputGroup label="Situation matrimoniale">
            <select
              className="input"
              value={inputs.maritalStatus}
              onChange={(e) => setInput('maritalStatus', e.target.value as MaritalStatus)}
            >
              <option value="SINGLE">Célibataire</option>
              <option value="MARRIED">Marié(e)</option>
              <option value="PACS">Pacsé(e)</option>
              <option value="DIVORCED">Divorcé(e)</option>
            </select>
          </InputGroup>
          <InputGroup label="Nombre d'enfants à charge">
            <NumberInput value={inputs.children} onChange={si('children')} min={0} max={6} />
          </InputGroup>
          <InputGroup label="Revenus autres membres du foyer">
            <NumberInput value={inputs.otherHouseholdIncome} onChange={si('otherHouseholdIncome')} suffix="€" />
          </InputGroup>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Charges & options</h3>
        <div className="space-y-3">
          <InputGroup label="Charges réelles déductibles">
            <NumberInput value={inputs.realExpenses} onChange={si('realExpenses')} suffix="€" />
          </InputGroup>
          <InputGroup label="Cotisations Madelin">
            <NumberInput value={inputs.madelivCotisations} onChange={si('madelivCotisations')} suffix="€" />
          </InputGroup>
          <InputGroup label="Dividendes souhaités (EURL/SASU/SARL)">
            <NumberInput value={inputs.desiredDividends} onChange={si('desiredDividends')} suffix="€" />
          </InputGroup>
          <InputGroup label="Frais gestion portage salarial">
            <NumberInput value={inputs.portageManagementFee} onChange={si('portageManagementFee')} min={0} max={30} suffix="%" />
          </InputGroup>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="libératoire"
              checked={inputs.useLibératoire}
              onChange={(e) => setInput('useLibératoire', e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="libératoire" className="text-sm text-gray-700">
              Versement libératoire (micro)
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
