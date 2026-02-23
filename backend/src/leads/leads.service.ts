import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { LeadStatus, Role } from '@prisma/client';

import { AuditLogService } from '../common/services/audit-log.service';

@Injectable()
export class LeadsService {
  constructor(
    private prisma: PrismaService,
    private auditLog: AuditLogService,
  ) {}

  async create(tenantId: string, dto: CreateLeadDto) {
    try {
      return await this.prisma.lead.create({
        data: {
          tenantId,
          phone: dto.phone,
          name: dto.name,
          status: LeadStatus.NEW,
        },
        include: {
          assignedTo: { select: { id: true, email: true, role: true } },
        },
      });
    } catch (e: any) {
      if (e.code === 'P2002') {
        throw new ConflictException(
          'Lead with this phone already exists in your tenant',
        );
      }
      throw e;
    }
  }

  async findAll(
    tenantId: string,
    userId: string,
    role: string,
    status?: string,
  ) {
    const where: any = { tenantId };

    if (role === Role.AGENT) {
      where.assignedToUserId = userId;
    }

    if (status && Object.values(LeadStatus).includes(status as LeadStatus)) {
      where.status = status as LeadStatus;
    }

    return this.prisma.lead.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, email: true, role: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async assign(tenantId: string, leadId: string, dto: AssignLeadDto) {
    // Verify lead belongs to tenant
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, tenantId },
    });
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    // Verify assignee belongs to same tenant
    const assignee = await this.prisma.user.findFirst({
      where: { id: dto.assignedToUserId, tenantId },
    });
    if (!assignee) {
      throw new NotFoundException('User not found in your tenant');
    }

    const updatedLead = await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        assignedToUserId: dto.assignedToUserId,
        status: LeadStatus.IN_PROGRESS,
      },
      include: {
        assignedTo: { select: { id: true, email: true, role: true } },
      },
    });

    // Log the assignment activity (Bonus)
    await this.auditLog.log({
      tenantId,
      action: 'LEAD_ASSIGNMENT',
      entityType: 'LEAD',
      entityId: leadId,
      metadata: { assignedToUserId: dto.assignedToUserId },
    });

    return updatedLead;
  }

  async findOne(tenantId: string, leadId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, tenantId },
      include: {
        assignedTo: { select: { id: true, email: true, role: true } },
      },
    });
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }
    return lead;
  }
}
