import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { WhatsappWebhookDto } from './dto/whatsapp-webhook.dto';

@Controller('webhooks')
export class WebhooksController {
  constructor(private webhooksService: WebhooksService) {}

  @Post('whatsapp')
  @HttpCode(HttpStatus.OK)
  handleWhatsapp(@Body() dto: WhatsappWebhookDto) {
    return this.webhooksService.handleWhatsapp(dto);
  }
}
