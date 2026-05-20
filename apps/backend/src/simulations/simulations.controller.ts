import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query,
  UseGuards, Res, HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { SimulationsService } from './simulations.service';
import { PdfService } from '../pdf/pdf.service';
import { SimulationInputDto } from './dto/simulation-input.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Simulations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('simulations')
export class SimulationsController {
  constructor(
    private simulationsService: SimulationsService,
    private pdfService: PdfService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Créer et sauvegarder une simulation' })
  create(@CurrentUser() user: any, @Body() dto: SimulationInputDto) {
    return this.simulationsService.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Liste des simulations de l\'utilisateur' })
  findAll(
    @CurrentUser() user: any,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.simulationsService.findAll(user.id, +page, +limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'une simulation' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.simulationsService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Renommer une simulation' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() body: { name: string },
  ) {
    return this.simulationsService.update(id, user.id, body);
  }

  @Delete(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Supprimer une simulation' })
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.simulationsService.remove(id, user.id);
  }

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Générer le PDF d\'une simulation' })
  async getPdf(@Param('id') id: string, @CurrentUser() user: any, @Res() res: Response) {
    const simulation = await this.simulationsService.findOne(id, user.id);
    const pdf = await this.pdfService.generateSimulationPdf(simulation, user);
    const filename = `simulation-${simulation.name.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdf);
  }
}
