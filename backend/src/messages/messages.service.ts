import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { MessageDirection, Role, LeadStatus } from '@prisma/client';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  private async getLeadOrFail(
    tenantId: string,
    leadId: string,
    userId: string,
    role: string,
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, tenantId },
    });
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }
    // Agent can only access leads assigned to them
    if (role === Role.AGENT && lead.assignedToUserId !== userId) {
      throw new ForbiddenException('You do not have access to this lead');
    }
    return lead;
  }

  async getMessages(
    tenantId: string,
    leadId: string,
    userId: string,
    role: string,
  ) {
    await this.getLeadOrFail(tenantId, leadId, userId, role);

    return this.prisma.message.findMany({
      where: { leadId, tenantId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async sendMessage(
    tenantId: string,
    leadId: string,
    userId: string,
    role: string,
    dto: CreateMessageDto,
  ) {
    await this.getLeadOrFail(tenantId, leadId, userId, role);

    // Update lead status to IN_PROGRESS when sending outbound
    await this.prisma.lead.update({
      where: { id: leadId },
      data: { status: LeadStatus.IN_PROGRESS },
    });

    return this.prisma.message.create({
      data: {
        tenantId,
        leadId,
        direction: MessageDirection.OUTBOUND,
        text: dto.text,
      },
    });
  }
}
