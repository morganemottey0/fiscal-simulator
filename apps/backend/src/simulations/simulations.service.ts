import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CalculationService } from './calculation.service';
import { SimulationInputDto } from './dto/simulation-input.dto';

@Injectable()
export class SimulationsService {
  constructor(
    private prisma: PrismaService,
    private calculationService: CalculationService,
  ) {}

  async create(userId: string, dto: SimulationInputDto) {
    const results = this.calculationService.calculateAll(dto);
    const best = results.reduce((prev, curr) =>
      curr.netMonthly > prev.netMonthly ? curr : prev
    );

    const { name, ...inputs } = dto;

    const simulation = await this.prisma.simulation.create({
      data: {
        userId,
        name,
        inputs: inputs as any,
        results: results as any,
        bestStatus: best.status,
        netMonthly: best.netMonthly,
      },
    });

    return { ...simulation, results };
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [simulations, total] = await Promise.all([
      this.prisma.simulation.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, name: true, bestStatus: true, netMonthly: true,
          createdAt: true, updatedAt: true,
          inputs: true,
        },
      }),
      this.prisma.simulation.count({ where: { userId } }),
    ]);
    return { simulations, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, userId: string) {
    const simulation = await this.prisma.simulation.findUnique({ where: { id } });
    if (!simulation) throw new NotFoundException('Simulation non trouvée');
    if (simulation.userId !== userId) throw new ForbiddenException();
    return simulation;
  }

  async update(id: string, userId: string, data: { name: string }) {
    await this.findOne(id, userId);
    return this.prisma.simulation.update({
      where: { id },
      data: { name: data.name },
    });
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);
    await this.prisma.simulation.delete({ where: { id } });
    return { message: 'Simulation supprimée' };
  }

  async findAllAdmin(page = 1, limit = 20, filters?: { bestStatus?: string; minRevenue?: number; maxRevenue?: number }) {
    const skip = (page - 1) * limit;
    const [simulations, total] = await Promise.all([
      this.prisma.simulation.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.simulation.count(),
    ]);
    return { simulations, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getStats() {
    const [totalUsers, totalSimulations, simulations] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.simulation.count(),
      this.prisma.simulation.findMany({
        select: { bestStatus: true, netMonthly: true, createdAt: true },
      }),
    ]);

    const statusCount: Record<string, number> = {};
    let totalNet = 0;
    const simulationsPerDay: Record<string, number> = {};

    for (const sim of simulations) {
      statusCount[sim.bestStatus] = (statusCount[sim.bestStatus] || 0) + 1;
      totalNet += sim.netMonthly;
      const day = sim.createdAt.toISOString().split('T')[0];
      simulationsPerDay[day] = (simulationsPerDay[day] || 0) + 1;
    }

    const mostUsedStatus = Object.entries(statusCount).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const avgNetMonthly = totalSimulations > 0 ? totalNet / totalSimulations : 0;

    const simPerDay = Object.entries(simulationsPerDay)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30);

    return { totalUsers, totalSimulations, mostUsedStatus, avgNetMonthly, simulationsPerDay: simPerDay };
  }
}
