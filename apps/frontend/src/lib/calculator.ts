/**
 * Calculs fiscaux côté client — utilisés pour les résultats en temps réel
 * (même logique que le backend, sans sauvegarde)
 */
import { SimulationInput, StatusResult, ActivityType, MaritalStatus } from '../types';

const IR_TRANCHES = [
  { min: 0, max: 11294, rate: 0 },
  { min: 11294, max: 28797, rate: 0.11 },
  { min: 28797, max: 82341, rate: 0.30 },
  { min: 82341, max: 177106, rate: 0.41 },
  { min: 177106, max: Infinity, rate: 0.45 },
];

const QF_PLAFOND_DEMI_PART = 1759;

function applyBareme(revenuParPart: number): number {
  let impot = 0;
  for (const tranche of IR_TRANCHES) {
    if (revenuParPart <= tranche.min) break;
    const imposable = Math.min(revenuParPart, tranche.max) - tranche.min;
    impot += imposable * tranche.rate;
  }
  return impot;
}

function getNbParts(maritalStatus: MaritalStatus, children: number): number {
  let parts = (maritalStatus === 'MARRIED' || maritalStatus === 'PACS') ? 2 : 1;
  for (let i = 1; i <= children; i++) {
    parts += i <= 2 ? 0.5 : 1;
  }
  return parts;
}

export function calculateIR(revenuImposable: number, maritalStatus: MaritalStatus, children: number): number {
  const parts = getNbParts(maritalStatus, children);
  const revenuParPart = revenuImposable / parts;
  const irParPart = applyBareme(revenuParPart);
  let ir = irParPart * parts;

  const partsRef = (maritalStatus === 'MARRIED' || maritalStatus === 'PACS') ? 2 : 1;
  const irSansEnfants = applyBareme(revenuImposable / partsRef) * partsRef;
  const avantage = irSansEnfants - ir;
  const nbDemiParts = (parts - partsRef) * 2;
  const plafond = nbDemiParts * QF_PLAFOND_DEMI_PART;

  if (avantage > plafond) {
    ir = irSansEnfants - plafond;
  }

  return Math.max(0, ir);
}

export function calculateAll(input: SimulationInput): StatusResult[] {
  return [
    calcMicro(input),
    calcEI(input),
    calcEURL(input),
    calcSASU(input),
    calcPortage(input),
    calcSalarie(input),
    calcSARL(input),
  ];
}

function calcMicro(input: SimulationInput): StatusResult {
  const { annualRevenue, activityType, maritalStatus, children, otherHouseholdIncome, useLibératoire } = input;

  const config = {
    ACHAT_REVENTE: { abattement: 0.71, cotis: 0.123, lib: 0.01 },
    SERVICE_BIC: { abattement: 0.50, cotis: 0.212, lib: 0.017 },
    SERVICE_BNC: { abattement: 0.34, cotis: 0.211, lib: 0.022 },
  }[activityType];

  const socialCharges = annualRevenue * config.cotis;
  const benefice = annualRevenue * (1 - config.abattement);

  let incomeTax: number;
  if (useLibératoire) {
    incomeTax = annualRevenue * config.lib;
  } else {
    const irTotal = calculateIR(benefice + otherHouseholdIncome, maritalStatus, children);
    const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
    incomeTax = Math.max(0, irTotal - irAutres);
  }

  const netAnnual = Math.max(0, annualRevenue - socialCharges - incomeTax);
  return buildResult('MICRO', 'Micro-entreprise', annualRevenue, socialCharges, benefice, incomeTax, netAnnual, 'LOW', 'VERY_SIMPLE');
}

function calcEI(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations } = input;
  const beneficeAvant = annualRevenue - realExpenses;
  const cotisations = beneficeAvant * 0.45;
  const beneficeNet = Math.max(0, beneficeAvant - cotisations - madelivCotisations);

  const irTotal = calculateIR(beneficeNet + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const incomeTax = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, annualRevenue - realExpenses - cotisations - madelivCotisations - incomeTax);
  return buildResult('EI', 'Entreprise Individuelle (réel)', annualRevenue, cotisations + madelivCotisations, beneficeNet, incomeTax, netAnnual, 'MEDIUM', 'SIMPLE');
}

function calcEURL(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations, desiredDividends } = input;
  const remuBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);
  const cotis = remuBrute * 0.40;
  const remuNette = remuBrute - cotis - madelivCotisations;

  const resultat = Math.max(0, annualRevenue - realExpenses - remuBrute - cotis);
  const is = resultat <= 42500 ? resultat * 0.15 : 42500 * 0.15 + (resultat - 42500) * 0.25;
  const divDispo = Math.min(desiredDividends, Math.max(0, resultat - is));
  const flatTax = divDispo * 0.30;

  const irTotal = calculateIR(remuNette + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const ir = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, remuNette + divDispo - flatTax - ir);
  return buildResult('EURL', 'EURL (IS)', annualRevenue, cotis + madelivCotisations, remuNette, ir + flatTax + is, netAnnual, 'MEDIUM', 'COMPLEX');
}

function calcSASU(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, desiredDividends } = input;
  const remuBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);
  const chargesPatron = remuBrute * 0.45;
  const chargesSal = remuBrute * 0.22;
  const salaireNet = remuBrute - chargesSal;
  const coutRemu = remuBrute + chargesPatron;

  const resultat = Math.max(0, annualRevenue - realExpenses - coutRemu);
  const is = resultat <= 42500 ? resultat * 0.15 : 42500 * 0.15 + (resultat - 42500) * 0.25;
  const divDispo = Math.min(desiredDividends, Math.max(0, resultat - is));
  const flatTax = divDispo * 0.30;

  const irTotal = calculateIR(salaireNet + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const ir = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, salaireNet + divDispo - flatTax - ir);
  return buildResult('SASU', 'SASU', annualRevenue, chargesPatron + chargesSal, salaireNet, ir + flatTax + is, netAnnual, 'HIGH', 'COMPLEX');
}

function calcPortage(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome, portageManagementFee } = input;
  const frais = annualRevenue * (portageManagementFee / 100);
  const caTouche = annualRevenue - frais;
  const brut = caTouche / 1.45;
  const chargesPatron = brut * 0.45;
  const chargesSal = brut * 0.22;
  const salaireNet = brut - chargesSal;

  const irTotal = calculateIR(salaireNet + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const incomeTax = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, salaireNet - incomeTax);
  return buildResult('PORTAGE', 'Portage salarial', annualRevenue, chargesPatron + chargesSal + frais, salaireNet, incomeTax, netAnnual, 'HIGH', 'VERY_SIMPLE');
}

function calcSalarie(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome } = input;
  const brut = annualRevenue / 1.45;
  const chargesPatron = annualRevenue - brut;
  const chargesSal = brut * 0.22;
  const salaireNet = brut - chargesSal;

  const irTotal = calculateIR(salaireNet + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const incomeTax = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, salaireNet - incomeTax);
  return buildResult('SALARIE', 'Salarié CDI', annualRevenue, chargesPatron + chargesSal, salaireNet, incomeTax, netAnnual, 'HIGH', 'VERY_SIMPLE');
}

function calcSARL(input: SimulationInput): StatusResult {
  const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations, desiredDividends } = input;
  const remuBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);
  const cotis = remuBrute * 0.40;
  const remuNette = remuBrute - cotis - madelivCotisations;

  const resultat = Math.max(0, annualRevenue - realExpenses - remuBrute - cotis);
  const is = resultat <= 42500 ? resultat * 0.15 : 42500 * 0.15 + (resultat - 42500) * 0.25;
  const divDispo = Math.min(desiredDividends, Math.max(0, resultat - is));
  const flatTax = divDispo * 0.30;

  const irTotal = calculateIR(remuNette + otherHouseholdIncome, maritalStatus, children);
  const irAutres = calculateIR(otherHouseholdIncome, maritalStatus, children);
  const ir = Math.max(0, irTotal - irAutres);

  const netAnnual = Math.max(0, remuNette + divDispo - flatTax - ir);
  return buildResult('SARL', 'SARL (gérant majoritaire)', annualRevenue, cotis + madelivCotisations, remuNette, ir + flatTax + is, netAnnual, 'MEDIUM', 'COMPLEX');
}

function buildResult(
  status: string,
  statusLabel: string,
  grossRevenue: number,
  socialCharges: number,
  taxableIncome: number,
  incomeTax: number,
  netAnnual: number,
  socialProtectionLevel: StatusResult['socialProtectionLevel'],
  adminComplexity: StatusResult['adminComplexity'],
): StatusResult {
  return {
    status,
    statusLabel,
    grossRevenue,
    socialCharges,
    taxableIncome,
    incomeTax,
    netAnnual,
    netMonthly: netAnnual / 12,
    effectiveTaxRate: grossRevenue > 0 ? incomeTax / grossRevenue : 0,
    globalChargeRate: grossRevenue > 0 ? (socialCharges + incomeTax) / grossRevenue : 0,
    socialProtectionLevel,
    adminComplexity,
  };
}
