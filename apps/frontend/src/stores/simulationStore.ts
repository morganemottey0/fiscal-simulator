import { create } from 'zustand';
import { SimulationInput, StatusResult } from '../types';
import { calculateAll } from '../lib/calculator';

const DEFAULT_INPUTS: SimulationInput = {
  name: 'Ma simulation',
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

interface SimulationState {
  inputs: SimulationInput;
  results: StatusResult[];
  currentSimulationId: string | null;
  isDirty: boolean;
  setInput: <K extends keyof SimulationInput>(key: K, value: SimulationInput[K]) => void;
  setInputs: (inputs: Partial<SimulationInput>) => void;
  setCurrentSimulationId: (id: string | null) => void;
  resetInputs: () => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  inputs: DEFAULT_INPUTS,
  results: calculateAll(DEFAULT_INPUTS),
  currentSimulationId: null,
  isDirty: false,

  setInput: (key, value) => {
    const newInputs = { ...get().inputs, [key]: value };
    set({ inputs: newInputs, results: calculateAll(newInputs), isDirty: true });
  },

  setInputs: (inputs) => {
    const newInputs = { ...get().inputs, ...inputs };
    set({ inputs: newInputs, results: calculateAll(newInputs), isDirty: true, currentSimulationId: null });
  },

  setCurrentSimulationId: (id) => set({ currentSimulationId: id, isDirty: false }),

  resetInputs: () => {
    set({ inputs: DEFAULT_INPUTS, results: calculateAll(DEFAULT_INPUTS), currentSimulationId: null, isDirty: false });
  },
}));
