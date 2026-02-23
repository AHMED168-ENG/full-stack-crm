import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('leads/:leadId/messages')
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Get()
  getMessages(@Param('leadId') leadId: string, @Request() req: any) {
    return this.messagesService.getMessages(
      req.user.tenantId,
      leadId,
      req.user.userId,
      req.user.role,
    );
  }

  @Post()
  sendMessage(
    @Param('leadId') leadId: string,
    @Body() dto: CreateMessageDto,
    @Request() req: any,
  ) {
    return this.messagesService.sendMessage(
      req.user.tenantId,
      leadId,
      req.user.userId,
      req.user.role,
      dto,
    );
  }
}
