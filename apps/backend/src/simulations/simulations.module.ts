import { Module } from '@nestjs/common';
import { SimulationsService } from './simulations.service';
import { SimulationsController } from './simulations.controller';
import { CalculationService } from './calculation.service';
import { PdfModule } from '../pdf/pdf.module';

@Module({
  imports: [PdfModule],
  providers: [SimulationsService, CalculationService],
  controllers: [SimulationsController],
  exports: [SimulationsService, CalculationService],
})
export class SimulationsModule {}
