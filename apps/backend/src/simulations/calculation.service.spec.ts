import { Test, TestingModule } from '@nestjs/testing';
import { CalculationService } from './calculation.service';
import { ActivityType, MaritalStatus } from './dto/simulation-input.dto';

describe('CalculationService', () => {
  let service: CalculationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CalculationService],
    }).compile();
    service = module.get<CalculationService>(CalculationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should calculate IR correctly for single person with 40k revenue', () => {
    const ir = service.calculateIR(40000, MaritalStatus.SINGLE, 0);
    // Tranche 0% : 0-11294 = 0
    // Tranche 11% : 11294-28797 = 17503 * 0.11 = 1925.33
    // Tranche 30% : 28797-40000 = 11203 * 0.30 = 3360.9
    // Total ≈ 5286
    expect(ir).toBeGreaterThan(5000);
    expect(ir).toBeLessThan(6000);
  });

  it('should give less IR for married couple', () => {
    const irSingle = service.calculateIR(60000, MaritalStatus.SINGLE, 0);
    const irMarried = service.calculateIR(60000, MaritalStatus.MARRIED, 0);
    expect(irMarried).toBeLessThan(irSingle);
  });

  it('should calculate all 7 statuses', () => {
    const results = service.calculateAll({
      name: 'Test',
      annualRevenue: 80000,
      activityType: ActivityType.SERVICE_BNC,
      maritalStatus: MaritalStatus.SINGLE,
      children: 0,
      otherHouseholdIncome: 0,
      realExpenses: 5000,
      madelivCotisations: 0,
      desiredDividends: 20000,
      portageManagementFee: 10,
      useLibératoire: false,
      taxYear: 2024,
    });
    expect(results).toHaveLength(7);
    results.forEach((r) => {
      expect(r.netMonthly).toBeGreaterThan(0);
      expect(r.globalChargeRate).toBeGreaterThan(0);
      expect(r.globalChargeRate).toBeLessThan(1);
    });
  });

  it('should have VERY_SIMPLE complexity for micro-entreprise', () => {
    const results = service.calculateAll({
      name: 'Test',
      annualRevenue: 50000,
      activityType: ActivityType.SERVICE_BNC,
      maritalStatus: MaritalStatus.SINGLE,
      children: 0,
      otherHouseholdIncome: 0,
      realExpenses: 0,
      madelivCotisations: 0,
      desiredDividends: 0,
      portageManagementFee: 10,
      useLibératoire: false,
      taxYear: 2024,
    });
    const micro = results.find((r) => r.status === 'MICRO');
    expect(micro.adminComplexity).toBe('VERY_SIMPLE');
  });
});
