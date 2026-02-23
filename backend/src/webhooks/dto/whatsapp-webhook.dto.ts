import { IsString, IsNumber } from 'class-validator';

export class WhatsappWebhookDto {
  @IsString()
  tenantId: string;

  @IsString()
  messageId: string;

  @IsString()
  phone: string;

  @IsString()
  text: string;

  @IsNumber()
  timestamp: number;
}
