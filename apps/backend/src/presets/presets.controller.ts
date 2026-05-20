import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PresetsService } from './presets.service';

@ApiTags('Presets')
@Controller('presets')
export class PresetsController {
  constructor(private presetsService: PresetsService) {}

  @Get()
  @ApiOperation({ summary: 'Liste des presets publics' })
  findAll() {
    return this.presetsService.findPublic();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Détail d\'un preset' })
  findOne(@Param('id') id: string) {
    return this.presetsService.findOne(id);
  }
}
