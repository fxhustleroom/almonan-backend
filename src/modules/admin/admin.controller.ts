import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

class CreateStaffDto { @IsString() fullName!: string; @IsString() email!: string; @IsString() phone!: string; @IsString() password!: string; @IsOptional() @IsString() staffRole?: string; }
class SetGatewayDto { @IsString() defaultGateway!: 'stripe'|'paystack'|'flutterwave'; }
class UpdateStudentPrivacyDto { @IsOptional() @IsBoolean() profileVisible?: boolean; }

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private prisma: PrismaService) {}

  @Get('dashboard')
  async dashboard() {
    const users = await this.prisma.user.count();
    const courses = await this.prisma.course.count();
    const enrollments = await this.prisma.enrollment.count();
    const payments = await this.prisma.payment.count();
    return ok({ users, courses, enrollments, payments });
  }

  @Get('students')
  async students(@Query('q') q?: string) {
    const where: any = {};
    if (q) where.OR = [{ fullName: { contains: q, mode: 'insensitive' } }, { matricNumber: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, select: { id: true, fullName: true, email: true, phone: true, role: true, matricNumber: true, profileVisible: true } });
    return ok(items);
  }

  @Patch('students/:studentId/privacy')
  async studentPrivacy(@Param('studentId') studentId: string, @Body() dto: UpdateStudentPrivacyDto) {
    const u = await this.prisma.user.update({ where: { id: studentId }, data: dto });
    return ok(u);
  }

  @Get('staff')
  async staff() {
    const items = await this.prisma.staffProfile.findMany({ include: { user: { select: { id: true, fullName: true, email: true, phone: true, role: true } } } });
    return ok(items);
  }

  @Post('settings/payment-gateway')
  async setGateway(@Body() dto: SetGatewayDto) {
    // In real app: store in Settings table. Here: ActivityLog.
    await this.prisma.activityLog.create({ data: { action: 'SET_DEFAULT_PAYMENT_GATEWAY', details: { gateway: dto.defaultGateway } } as any });
    return ok({ defaultGateway: dto.defaultGateway });
  }
}
