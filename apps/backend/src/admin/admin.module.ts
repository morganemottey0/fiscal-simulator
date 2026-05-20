import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { UsersModule } from '../users/users.module';
import { SimulationsModule } from '../simulations/simulations.module';
import { PresetsModule } from '../presets/presets.module';

@Module({
  imports: [UsersModule, SimulationsModule, PresetsModule],
  controllers: [AdminController],
})
export class AdminModule {}
