export const fmt = (n: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(n);

export const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

export const STATUS_LABELS: Record<string, string> = {
  MICRO: 'Micro-entreprise',
  EI: 'EI au réel',
  EURL: 'EURL (IS)',
  SASU: 'SASU',
  PORTAGE: 'Portage salarial',
  SALARIE: 'Salarié CDI',
  SARL: 'SARL (gérant maj.)',
};

export const MARITAL_LABELS: Record<string, string> = {
  SINGLE: 'Célibataire',
  MARRIED: 'Marié(e)',
  PACS: 'Pacsé(e)',
  DIVORCED: 'Divorcé(e)',
};

export const ACTIVITY_LABELS: Record<string, string> = {
  ACHAT_REVENTE: 'Achat-Revente',
  SERVICE_BIC: 'Services (BIC)',
  SERVICE_BNC: 'Services (BNC)',
};

export const PROTECTION_LABELS: Record<string, string> = {
  LOW: 'Faible',
  MEDIUM: 'Moyenne',
  HIGH: 'Élevée',
};

export const COMPLEXITY_LABELS: Record<string, string> = {
  VERY_SIMPLE: 'Très simple',
  SIMPLE: 'Simple',
  COMPLEX: 'Complexe',
};

export const PROTECTION_COLORS: Record<string, string> = {
  LOW: 'text-red-600 bg-red-50',
  MEDIUM: 'text-yellow-600 bg-yellow-50',
  HIGH: 'text-green-600 bg-green-50',
};

export const COMPLEXITY_COLORS: Record<string, string> = {
  VERY_SIMPLE: 'text-green-600 bg-green-50',
  SIMPLE: 'text-blue-600 bg-blue-50',
  COMPLEX: 'text-orange-600 bg-orange-50',
};
