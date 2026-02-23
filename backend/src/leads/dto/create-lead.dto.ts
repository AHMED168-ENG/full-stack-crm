import { IsString, IsOptional } from 'class-validator';

export class CreateLeadDto {
  @IsString()
  phone: string;

  @IsString()
  @IsOptional()
  name?: string;
}
