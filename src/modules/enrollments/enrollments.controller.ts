import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { IsString } from 'class-validator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

class EnrollDto { @IsString() courseId!: string; }

@ApiTags('Enrollments')
@ApiBearerAuth()
@Controller()
export class EnrollmentsController {
  constructor(private prisma: PrismaService) {}

  @Post('enrollments')
  async enroll(@Req() req: any, @Body() dto: EnrollDto) {
    const userId = req.user.userId as string;
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) return ok({ error: 'Course not found' });
    const enrollment = await this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId: dto.courseId } },
      create: { userId, courseId: dto.courseId, status: course.isFree || course.price === 0 ? 'ACTIVE' : 'PENDING_PAYMENT' },
      update: {},
    });
    return ok(enrollment);
  }

  @Get('enrollments/my')
  async myEnrollments(@Req() req: any) {
    const userId = req.user.userId as string;
    const items = await this.prisma.enrollment.findMany({ where: { userId }, include: { course: true }, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('enrollments/:enrollmentId')
  async enrollment(@Req() req: any, @Param('enrollmentId') enrollmentId: string) {
    const userId = req.user.userId as string;
    const item = await this.prisma.enrollment.findFirst({ where: { id: enrollmentId, userId }, include: { course: true } });
    return ok(item);
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post('admin/enrollments/:enrollmentId/activate')
  async activate(@Param('enrollmentId') enrollmentId: string) {
    const updated = await this.prisma.enrollment.update({ where: { id: enrollmentId }, data: { status: 'ACTIVE' } });
    return ok(updated);
  }
}
