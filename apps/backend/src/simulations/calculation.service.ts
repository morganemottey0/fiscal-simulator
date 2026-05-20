import { Injectable } from '@nestjs/common';
import { SimulationInputDto, ActivityType, MaritalStatus } from './dto/simulation-input.dto';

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
  socialProtectionLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  adminComplexity: 'VERY_SIMPLE' | 'SIMPLE' | 'COMPLEX';
}

// Barème IR 2024
const IR_TRANCHES = [
  { min: 0, max: 11294, rate: 0 },
  { min: 11294, max: 28797, rate: 0.11 },
  { min: 28797, max: 82341, rate: 0.30 },
  { min: 82341, max: 177106, rate: 0.41 },
  { min: 177106, max: Infinity, rate: 0.45 },
];

// Plafond avantage quotient familial 2024 (par demi-part)
const QF_PLAFOND_DEMI_PART = 1759;

@Injectable()
export class CalculationService {
  /**
   * Calcule l'impôt sur le revenu avec quotient familial
   */
  calculateIR(revenuImposable: number, maritalStatus: MaritalStatus, children: number): number {
    const parts = this.getNbParts(maritalStatus, children);
    const revenuParPart = revenuImposable / parts;

    const irParPart = this.applyBareme(revenuParPart);
    let ir = irParPart * parts;

    // Plafonnement avantage quotient familial
    const partsRef = maritalStatus === MaritalStatus.MARRIED || maritalStatus === MaritalStatus.PACS ? 2 : 1;
    const irSansEnfants = this.applyBareme(revenuImposable / partsRef) * partsRef;
    const avantage = irSansEnfants - ir;
    const nbDemiParts = (parts - partsRef) * 2;
    const plafond = nbDemiParts * QF_PLAFOND_DEMI_PART;

    if (avantage > plafond) {
      ir = irSansEnfants - plafond;
    }

    return Math.max(0, ir);
  }

  private getNbParts(maritalStatus: MaritalStatus, children: number): number {
    let parts = maritalStatus === MaritalStatus.MARRIED || maritalStatus === MaritalStatus.PACS ? 2 : 1;
    for (let i = 1; i <= children; i++) {
      parts += i <= 2 ? 0.5 : 1;
    }
    return parts;
  }

  private applyBareme(revenuParPart: number): number {
    let impot = 0;
    for (const tranche of IR_TRANCHES) {
      if (revenuParPart <= tranche.min) break;
      const imposable = Math.min(revenuParPart, tranche.max) - tranche.min;
      impot += imposable * tranche.rate;
    }
    return impot;
  }

  calculateAll(input: SimulationInputDto): StatusResult[] {
    const results = [
      this.calcMicroEntreprise(input),
      this.calcEntrepriseIndividuelle(input),
      this.calcEURL(input),
      this.calcSASU(input),
      this.calcPortage(input),
      this.calcSalarieCDI(input),
      this.calcSARL(input),
    ];
    return results;
  }

  /**
   * 1. Micro-entreprise
   */
  private calcMicroEntreprise(input: SimulationInputDto): StatusResult {
    const { annualRevenue, activityType, maritalStatus, children, otherHouseholdIncome, useLibératoire } = input;

    let abattement: number;
    let cotisationsRate: number;
    let libératoireRate: number;

    switch (activityType) {
      case ActivityType.ACHAT_REVENTE:
        abattement = 0.71;
        cotisationsRate = 0.123;
        libératoireRate = 0.01;
        break;
      case ActivityType.SERVICE_BIC:
        abattement = 0.50;
        cotisationsRate = 0.212;
        libératoireRate = 0.017;
        break;
      default: // SERVICE_BNC
        abattement = 0.34;
        cotisationsRate = 0.211;
        libératoireRate = 0.022;
    }

    const socialCharges = annualRevenue * cotisationsRate;
    const benefice = annualRevenue * (1 - abattement);

    let incomeTax: number;
    if (useLibératoire) {
      incomeTax = annualRevenue * libératoireRate;
    } else {
      const revenuFoyer = benefice + otherHouseholdIncome;
      incomeTax = this.calculateIR(revenuFoyer, maritalStatus, children) - this.calculateIR(otherHouseholdIncome, maritalStatus, children);
      incomeTax = Math.max(0, incomeTax);
    }

    const netAnnual = annualRevenue - socialCharges - incomeTax;
    const netMonthly = netAnnual / 12;

    return {
      status: 'MICRO',
      statusLabel: 'Micro-entreprise',
      grossRevenue: annualRevenue,
      socialCharges,
      taxableIncome: benefice,
      incomeTax,
      netAnnual,
      netMonthly,
      effectiveTaxRate: annualRevenue > 0 ? incomeTax / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? (socialCharges + incomeTax) / annualRevenue : 0,
      socialProtectionLevel: 'LOW',
      adminComplexity: 'VERY_SIMPLE',
    };
  }

  /**
   * 2. Entreprise Individuelle au réel
   */
  private calcEntrepriseIndividuelle(input: SimulationInputDto): StatusResult {
    const { annualRevenue, activityType, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations } = input;

    // Calcul itératif cotisations TNS ~45% du bénéfice
    // Les cotisations sont déductibles du bénéfice, donc calcul circulaire résolu par itération
    let beneficeAvantCotis = annualRevenue - realExpenses;
    let cotisations = 0;
    for (let i = 0; i < 10; i++) {
      const base = Math.max(0, beneficeAvantCotis - cotisations);
      cotisations = base * 0.45;
    }
    // Cotisations Madelin déductibles
    cotisations = Math.max(0, beneficeAvantCotis * 0.45);
    const csgDeductible = cotisations * 0.068 / 0.45; // simplification CSG déductible

    const beneficeNet = Math.max(0, beneficeAvantCotis - cotisations - madelivCotisations);
    const revenuFoyer = beneficeNet + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const incomeTax = Math.max(0, irFoyer - irAutres);

    const netAnnual = annualRevenue - realExpenses - cotisations - madelivCotisations - incomeTax;
    const netMonthly = netAnnual / 12;

    return {
      status: 'EI',
      statusLabel: 'Entreprise Individuelle (réel)',
      grossRevenue: annualRevenue,
      socialCharges: cotisations + madelivCotisations,
      taxableIncome: beneficeNet,
      incomeTax,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? incomeTax / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? (cotisations + madelivCotisations + incomeTax) / annualRevenue : 0,
      socialProtectionLevel: 'MEDIUM',
      adminComplexity: 'SIMPLE',
    };
  }

  /**
   * 3. EURL à l'IS
   */
  private calcEURL(input: SimulationInputDto): StatusResult {
    const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations, desiredDividends } = input;

    // Rémunération gérant = CA - charges - dividendes
    const remunerationBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);

    // Cotisations TNS gérant ~45% de la rémunération nette (calcul simplifié)
    const cotisationsTNS = remunerationBrute * 0.40;
    const remunerationNette = remunerationBrute - cotisationsTNS - madelivCotisations;

    // IS sur le résultat de la société
    const resultatSociete = Math.max(0, annualRevenue - realExpenses - remunerationBrute - cotisationsTNS);
    const is = resultatSociete <= 42500
      ? resultatSociete * 0.15
      : 42500 * 0.15 + (resultatSociete - 42500) * 0.25;

    // Dividendes disponibles après IS
    const dividendesDisponibles = Math.min(desiredDividends, Math.max(0, resultatSociete - is));

    // Flat tax dividendes 30% (12.8% IR + 17.2% PS)
    const flatTaxDividendes = dividendesDisponibles * 0.30;

    // IR sur la rémunération
    const revenuFoyer = remunerationNette + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const irRemuneration = Math.max(0, irFoyer - irAutres);

    const totalCharges = cotisationsTNS + madelivCotisations + is + irRemuneration + flatTaxDividendes;
    const netAnnual = annualRevenue - realExpenses - totalCharges;
    const netMonthly = netAnnual / 12;

    return {
      status: 'EURL',
      statusLabel: 'EURL (IS)',
      grossRevenue: annualRevenue,
      socialCharges: cotisationsTNS + madelivCotisations,
      taxableIncome: remunerationNette,
      incomeTax: irRemuneration + flatTaxDividendes + is,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? (irRemuneration + flatTaxDividendes) / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? totalCharges / annualRevenue : 0,
      socialProtectionLevel: 'MEDIUM',
      adminComplexity: 'COMPLEX',
    };
  }

  /**
   * 4. SASU
   */
  private calcSASU(input: SimulationInputDto): StatusResult {
    const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, desiredDividends } = input;

    // Rémunération brute président = CA - charges - dividendes cible
    const remunerationBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);

    // Charges patronales ~45% + salariales ~22% du brut
    const chargesPatronales = remunerationBrute * 0.45;
    const chargesSalariales = remunerationBrute * 0.22;
    const totalChargeSociale = chargesPatronales + chargesSalariales;
    const salaireNet = remunerationBrute - chargesSalariales;

    // Coût total rémunération = brut + patronales
    const coutRemuneration = remunerationBrute + chargesPatronales;

    // Résultat société avant IS
    const resultatSociete = Math.max(0, annualRevenue - realExpenses - coutRemuneration);
    const is = resultatSociete <= 42500
      ? resultatSociete * 0.15
      : 42500 * 0.15 + (resultatSociete - 42500) * 0.25;

    // Dividendes disponibles
    const dividendesDisponibles = Math.min(desiredDividends, Math.max(0, resultatSociete - is));

    // Flat tax dividendes 30% (pas de cotisations sociales sur dividendes en SASU)
    const flatTaxDividendes = dividendesDisponibles * 0.30;

    // IR sur salaire net
    const revenuFoyer = salaireNet + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const irSalaire = Math.max(0, irFoyer - irAutres);

    const totalCharges = totalChargeSociale + is + irSalaire + flatTaxDividendes;
    const netAnnual = salaireNet + dividendesDisponibles - flatTaxDividendes - irSalaire;
    const netMonthly = netAnnual / 12;

    return {
      status: 'SASU',
      statusLabel: 'SASU',
      grossRevenue: annualRevenue,
      socialCharges: totalChargeSociale,
      taxableIncome: salaireNet,
      incomeTax: irSalaire + flatTaxDividendes + is,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? (irSalaire + flatTaxDividendes) / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? totalCharges / annualRevenue : 0,
      socialProtectionLevel: 'HIGH',
      adminComplexity: 'COMPLEX',
    };
  }

  /**
   * 5. Portage salarial
   */
  private calcPortage(input: SimulationInputDto): StatusResult {
    const { annualRevenue, maritalStatus, children, otherHouseholdIncome, portageManagementFee } = input;

    // Frais de gestion déduits en premier
    const fraisGestion = annualRevenue * (portageManagementFee / 100);
    const caTouche = annualRevenue - fraisGestion;

    // Charges patronales ~45% + salariales ~22%
    // caTouche = brut + patronales = brut * 1.45
    const brut = caTouche / 1.45;
    const chargesPatronales = brut * 0.45;
    const chargesSalariales = brut * 0.22;
    const salaireNet = brut - chargesSalariales;

    const totalChargesSociales = chargesPatronales + chargesSalariales + fraisGestion;

    // IR
    const revenuFoyer = salaireNet + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const incomeTax = Math.max(0, irFoyer - irAutres);

    const netAnnual = salaireNet - incomeTax;
    const netMonthly = netAnnual / 12;

    return {
      status: 'PORTAGE',
      statusLabel: 'Portage salarial',
      grossRevenue: annualRevenue,
      socialCharges: totalChargesSociales,
      taxableIncome: salaireNet,
      incomeTax,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? incomeTax / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? (totalChargesSociales + incomeTax) / annualRevenue : 0,
      socialProtectionLevel: 'HIGH',
      adminComplexity: 'VERY_SIMPLE',
    };
  }

  /**
   * 6. Salarié CDI
   * annualRevenue = salaire brut annuel total (brut chargé)
   */
  private calcSalarieCDI(input: SimulationInputDto): StatusResult {
    const { annualRevenue, maritalStatus, children, otherHouseholdIncome } = input;

    // annualRevenue = coût total employeur
    // brut = coût / 1.45
    const brut = annualRevenue / 1.45;
    const chargesPatronales = annualRevenue - brut;
    const chargesSalariales = brut * 0.22;
    const salaireNet = brut - chargesSalariales;

    const totalChargesSociales = chargesPatronales + chargesSalariales;

    const revenuFoyer = salaireNet + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const incomeTax = Math.max(0, irFoyer - irAutres);

    const netAnnual = salaireNet - incomeTax;
    const netMonthly = netAnnual / 12;

    return {
      status: 'SALARIE',
      statusLabel: 'Salarié CDI',
      grossRevenue: annualRevenue,
      socialCharges: totalChargesSociales,
      taxableIncome: salaireNet,
      incomeTax,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? incomeTax / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? (totalChargesSociales + incomeTax) / annualRevenue : 0,
      socialProtectionLevel: 'HIGH',
      adminComplexity: 'VERY_SIMPLE',
    };
  }

  /**
   * 7. SARL gérant majoritaire
   */
  private calcSARL(input: SimulationInputDto): StatusResult {
    const { annualRevenue, maritalStatus, children, otherHouseholdIncome, realExpenses, madelivCotisations, desiredDividends } = input;

    // Similaire à EURL mais dividendes soumis à prélèvements sociaux 17.2%
    const remunerationBrute = Math.max(0, annualRevenue - realExpenses - desiredDividends);
    const cotisationsTNS = remunerationBrute * 0.40;
    const remunerationNette = remunerationBrute - cotisationsTNS - madelivCotisations;

    const resultatSociete = Math.max(0, annualRevenue - realExpenses - remunerationBrute - cotisationsTNS);
    const is = resultatSociete <= 42500
      ? resultatSociete * 0.15
      : 42500 * 0.15 + (resultatSociete - 42500) * 0.25;

    const dividendesDisponibles = Math.min(desiredDividends, Math.max(0, resultatSociete - is));

    // En SARL, dividendes > 10% du capital social soumis à cotisations TNS (simplification: flat tax 30% + prélèvements sociaux 17.2% intégrés)
    const flatTaxDividendes = dividendesDisponibles * 0.30;

    const revenuFoyer = remunerationNette + otherHouseholdIncome;
    const irFoyer = this.calculateIR(revenuFoyer, maritalStatus, children);
    const irAutres = this.calculateIR(otherHouseholdIncome, maritalStatus, children);
    const irRemuneration = Math.max(0, irFoyer - irAutres);

    const totalCharges = cotisationsTNS + madelivCotisations + is + irRemuneration + flatTaxDividendes;
    const netAnnual = remunerationNette + dividendesDisponibles - flatTaxDividendes - irRemuneration;
    const netMonthly = netAnnual / 12;

    return {
      status: 'SARL',
      statusLabel: 'SARL (gérant majoritaire)',
      grossRevenue: annualRevenue,
      socialCharges: cotisationsTNS + madelivCotisations,
      taxableIncome: remunerationNette,
      incomeTax: irRemuneration + flatTaxDividendes + is,
      netAnnual: Math.max(0, netAnnual),
      netMonthly: Math.max(0, netMonthly),
      effectiveTaxRate: annualRevenue > 0 ? (irRemuneration + flatTaxDividendes) / annualRevenue : 0,
      globalChargeRate: annualRevenue > 0 ? totalCharges / annualRevenue : 0,
      socialProtectionLevel: 'MEDIUM',
      adminComplexity: 'COMPLEX',
    };
  }
}
