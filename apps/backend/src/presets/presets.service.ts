import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PresetsService {
  constructor(private prisma: PrismaService) {}

  async findPublic() {
    return this.prisma.preset.findMany({
      where: { isPublic: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const preset = await this.prisma.preset.findUnique({ where: { id } });
    if (!preset) throw new NotFoundException('Preset non trouvé');
    return preset;
  }

  async create(data: { name: string; description?: string; inputs: any; isPublic?: boolean }) {
    return this.prisma.preset.create({ data });
  }

  async update(id: string, data: Partial<{ name: string; description: string; inputs: any; isPublic: boolean }>) {
    await this.findOne(id);
    return this.prisma.preset.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.preset.delete({ where: { id } });
    return { message: 'Preset supprimé' };
  }
}
