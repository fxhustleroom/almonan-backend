import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsOptional, IsString } from 'class-validator';

class CreateTicketDto { @IsString() subject!: string; @IsString() message!: string; @IsOptional() @IsString() priority?: string; }
class UpdateTicketDto { @IsOptional() @IsString() status?: string; @IsOptional() @IsString() adminNote?: string; }

@ApiTags('Support')
@ApiBearerAuth()
@Controller()
export class SupportController {
  constructor(private prisma: PrismaService) {}

  @Post('support/tickets')
  async create(@Req() req: any, @Body() dto: CreateTicketDto) {
    const userId = req.user.userId as string;
    const t = await this.prisma.supportTicket.create({ data: { userId, subject: dto.subject, message: dto.message, priority: dto.priority ?? 'medium' } });
    return ok(t);
  }

  @Get('support/tickets/my')
  async my(@Req() req: any) {
    const userId = req.user.userId as string;
    const items = await this.prisma.supportTicket.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }
}

@ApiTags('Support (Admin)')
@ApiBearerAuth()
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('admin/support')
export class AdminSupportController {
  constructor(private prisma: PrismaService) {}

  @Get('tickets')
  async all() {
    const items = await this.prisma.supportTicket.findMany({ include: { user: { select: { id: true, fullName: true, matricNumber: true } } }, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Patch('tickets/:ticketId')
  async update(@Param('ticketId') ticketId: string, @Body() dto: UpdateTicketDto) {
    const t = await this.prisma.supportTicket.update({ where: { id: ticketId }, data: { status: dto.status as any, adminNote: dto.adminNote } });
    return ok(t);
  }
}
