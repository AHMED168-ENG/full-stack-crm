import { Processor, Process } from '@nestjs/bull';
import * as Bull from 'bull';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeadStatus, MessageDirection, Role } from '@prisma/client';

interface InboundMessageJob {
  tenantId: string;
  messageId: string;
  phone: string;
  text: string;
  timestamp: number;
}

@Processor('inbound_message')
@Injectable()
export class InboundMessageProcessor {
  private readonly logger = new Logger(InboundMessageProcessor.name);

  constructor(private prisma: PrismaService) {}

  @Process('process')
  async handleInboundMessage(job: Bull.Job<InboundMessageJob>) {
    const startTime = Date.now();
    const { tenantId, phone, text } = job.data;

    this.logger.log(
      `Processing inbound message for tenant ${tenantId}, phone ${phone}`,
    );

    try {
      // 1. Find or create lead by (tenantId, phone)
      let lead = await this.prisma.lead.findUnique({
        where: {
          tenantId_phone: { tenantId, phone },
        },
      });

      if (!lead) {
        lead = await this.prisma.lead.create({
          data: {
            tenantId,
            phone,
            status: LeadStatus.NEW,
          },
        });
        this.logger.log(`Created new lead ${lead.id} for phone ${phone}`);
      }

      // 2. Create INBOUND message
      await this.prisma.message.create({
        data: {
          tenantId,
          leadId: lead.id,
          direction: MessageDirection.INBOUND,
          text,
        },
      });

      // 3. Auto-assign if unassigned — find least-loaded AGENT in tenant
      if (!lead.assignedToUserId) {
        const leastLoadedAgent = await this.findLeastLoadedAgent(tenantId);
        if (leastLoadedAgent) {
          await this.prisma.lead.update({
            where: { id: lead.id },
            data: {
              assignedToUserId: leastLoadedAgent.id,
              status: LeadStatus.IN_PROGRESS,
            },
          });
          this.logger.log(
            `Auto-assigned lead ${lead.id} to agent ${leastLoadedAgent.id}`,
          );
        }
      }

      const processingTime = Date.now() - startTime;
      this.logger.log(`✅ Job processed in ${processingTime}ms`);
    } catch (error) {
      this.logger.error(`❌ Failed to process inbound message: ${error}`);
      throw error;
    }
  }

  private async findLeastLoadedAgent(tenantId: string) {
    const agents = await this.prisma.user.findMany({
      where: { tenantId, role: Role.AGENT },
      select: { id: true },
    });

    if (agents.length === 0) return null;

    const agentLoads = await Promise.all(
      agents.map(async (agent) => {
        const count = await this.prisma.lead.count({
          where: {
            tenantId,
            assignedToUserId: agent.id,
            status: { not: LeadStatus.CLOSED },
          },
        });
        return { id: agent.id, count };
      }),
    );

    agentLoads.sort((a, b) => a.count - b.count);
    return agentLoads[0];
  }
}
