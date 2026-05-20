import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString, IsNumber, IsEnum, IsBoolean, IsOptional,
  Min, Max, IsInt,
} from 'class-validator';

export enum ActivityType {
  ACHAT_REVENTE = 'ACHAT_REVENTE',
  SERVICE_BIC = 'SERVICE_BIC',
  SERVICE_BNC = 'SERVICE_BNC',
}

export enum MaritalStatus {
  SINGLE = 'SINGLE',
  MARRIED = 'MARRIED',
  PACS = 'PACS',
  DIVORCED = 'DIVORCED',
}

export class SimulationInputDto {
  @ApiProperty({ example: 'Ma simulation 2024' })
  @IsString()
  name: string;

  @ApiProperty({ example: 80000, description: 'CA HT ou salaire brut annuel' })
  @IsNumber()
  @Min(0)
  annualRevenue: number;

  @ApiProperty({ enum: ActivityType })
  @IsEnum(ActivityType)
  activityType: ActivityType;

  @ApiProperty({ enum: MaritalStatus })
  @IsEnum(MaritalStatus)
  maritalStatus: MaritalStatus;

  @ApiProperty({ example: 0, minimum: 0, maximum: 6 })
  @IsInt()
  @Min(0)
  @Max(6)
  children: number;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  otherHouseholdIncome: number = 0;

  @ApiPropertyOptional({ example: 5000 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  realExpenses: number = 0;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  madelivCotisations: number = 0;

  @ApiPropertyOptional({ example: 20000 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  desiredDividends: number = 0;

  @ApiPropertyOptional({ example: 10, description: 'Frais gestion portage en %' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(30)
  portageManagementFee: number = 10;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  useLibératoire: boolean = false;

  @ApiPropertyOptional({ example: 2024 })
  @IsInt()
  @IsOptional()
  taxYear: number = 2024;
}
