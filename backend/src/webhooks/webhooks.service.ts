import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InjectQueue } from '@nestjs/bull';
import * as Bull from 'bull';
import { WhatsappWebhookDto } from './dto/whatsapp-webhook.dto';

@Injectable()
export class WebhooksService {
  constructor(
    private prisma: PrismaService,
    @InjectQueue('inbound_message') private inboundQueue: Bull.Queue,
  ) {}

  async handleWhatsapp(dto: WhatsappWebhookDto) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: dto.tenantId },
    });
    if (!tenant) {
      throw new BadRequestException('Tenant not found');
    }

    // Idempotency check — return 200 if already processed
    const existingEvent = await this.prisma.inboundEvent.findUnique({
      where: {
        tenantId_messageId: {
          tenantId: dto.tenantId,
          messageId: dto.messageId,
        },
      },
    });

    if (existingEvent) {
      return { status: 'already_processed' };
    }

    // Create idempotency record
    await this.prisma.inboundEvent.create({
      data: {
        tenantId: dto.tenantId,
        messageId: dto.messageId,
      },
    });

    // Enqueue job for async processing — return 200 immediately
    await this.inboundQueue.add('process', {
      tenantId: dto.tenantId,
      messageId: dto.messageId,
      phone: dto.phone,
      text: dto.text,
      timestamp: dto.timestamp,
    });

    return { status: 'queued' };
  }
}
