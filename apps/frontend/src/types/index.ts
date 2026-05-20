export type ActivityType = 'ACHAT_REVENTE' | 'SERVICE_BIC' | 'SERVICE_BNC';
export type MaritalStatus = 'SINGLE' | 'MARRIED' | 'PACS' | 'DIVORCED';
export type Role = 'USER' | 'ADMIN';
export type SocialProtectionLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type AdminComplexity = 'VERY_SIMPLE' | 'SIMPLE' | 'COMPLEX';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  createdAt?: string;
}

export interface SimulationInput {
  name: string;
  annualRevenue: number;
  activityType: ActivityType;
  maritalStatus: MaritalStatus;
  children: number;
  otherHouseholdIncome: number;
  realExpenses: number;
  madelivCotisations: number;
  desiredDividends: number;
  portageManagementFee: number;
  useLibératoire: boolean;
  taxYear: number;
}

export interface StatusResult {
  status: string;
  statusLabel: string;
  grossRevenue: number;
  socialCharges: number;
  taxableIncome: number;
  incomeTax: number;
  netAnnual: number;
  netMonthly: number;
  effectiveTaxRate: number;
  globalChargeRate: number;
  socialProtectionLevel: SocialProtectionLevel;
  adminComplexity: AdminComplexity;
}

export interface Simulation {
  id: string;
  name: string;
  inputs: Omit<SimulationInput, 'name'>;
  results: StatusResult[];
  bestStatus: string;
  netMonthly: number;
  createdAt: string;
  updatedAt: string;
}

export interface Preset {
  id: string;
  name: string;
  description?: string;
  inputs: Omit<SimulationInput, 'name'>;
  isPublic: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminStats {
  totalUsers: number;
  totalSimulations: number;
  mostUsedStatus: string;
  avgNetMonthly: number;
  simulationsPerDay: { date: string; count: number }[];
}
