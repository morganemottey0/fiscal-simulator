import {
  Controller, Get, Patch, Delete, Body, Param, Query,
  UseGuards, HttpCode, Post,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsersService } from '../users/users.service';
import { SimulationsService } from '../simulations/simulations.service';
import { PresetsService } from '../presets/presets.service';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private usersService: UsersService,
    private simulationsService: SimulationsService,
    private presetsService: PresetsService,
  ) {}

  @Get('users')
  @ApiOperation({ summary: 'Liste tous les utilisateurs' })
  getUsers(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('search') search?: string,
  ) {
    return this.usersService.findAll(+page, +limit, search);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Détail d\'un utilisateur' })
  getUser(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Changer le rôle d\'un utilisateur' })
  changeRole(@Param('id') id: string, @Body() body: { role: 'USER' | 'ADMIN' }) {
    return this.usersService.changeRole(id, body.role);
  }

  @Delete('users/:id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Supprimer un compte utilisateur' })
  deleteUser(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }

  @Get('simulations')
  @ApiOperation({ summary: 'Toutes les simulations' })
  getSimulations(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.simulationsService.findAllAdmin(+page, +limit);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques globales' })
  getStats() {
    return this.simulationsService.getStats();
  }

  @Post('presets')
  @ApiOperation({ summary: 'Créer un preset public' })
  createPreset(@Body() body: { name: string; description?: string; inputs: any; isPublic?: boolean }) {
    return this.presetsService.create({ ...body, isPublic: body.isPublic ?? true });
  }

  @Patch('presets/:id')
  @ApiOperation({ summary: 'Modifier un preset' })
  updatePreset(@Param('id') id: string, @Body() body: any) {
    return this.presetsService.update(id, body);
  }

  @Delete('presets/:id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Supprimer un preset' })
  deletePreset(@Param('id') id: string) {
    return this.presetsService.remove(id);
  }
}
