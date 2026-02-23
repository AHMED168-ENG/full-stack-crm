import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { AssignLeadDto } from './dto/assign-lead.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('leads')
export class LeadsController {
  constructor(private leadsService: LeadsService) {}

  @Roles(Role.ADMIN)
  @Post()
  create(@Body() dto: CreateLeadDto, @Request() req: any) {
    return this.leadsService.create(req.user.tenantId, dto);
  }

  @Get()
  findAll(@Request() req: any, @Query('status') status?: string) {
    return this.leadsService.findAll(
      req.user.tenantId,
      req.user.userId,
      req.user.role,
      status,
    );
  }

  @Roles(Role.ADMIN)
  @Patch(':id/assign')
  assign(
    @Param('id') id: string,
    @Body() dto: AssignLeadDto,
    @Request() req: any,
  ) {
    return this.leadsService.assign(req.user.tenantId, id, dto);
  }
}
