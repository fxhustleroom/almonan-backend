import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

@ApiTags('Staff')
@ApiBearerAuth()
@Roles(UserRole.STAFF, UserRole.ADMIN)
@Controller('staff')
export class StaffController {
  constructor(private prisma: PrismaService) {}

  @Get('dashboard')
  async dashboard(@Req() req: any) {
    const userId = req.user.userId as string;
    const staff = await this.prisma.staffProfile.findUnique({ where: { userId } });
    const courses = staff ? await this.prisma.course.findMany({ where: { instructorId: staff.id }, orderBy: { createdAt: 'desc' } }) : [];
    const pendingSubmissions = await this.prisma.assignmentSubmission.count({ where: { score: null } });
    return ok({ staff, courses, pendingSubmissions });
  }

  @Get('assignments/submissions')
  async submissions(@Query('assignmentId') assignmentId?: string) {
    const where: any = {};
    if (assignmentId) where.assignmentId = assignmentId;
    const items = await this.prisma.assignmentSubmission.findMany({ where, include: { assignment: true, user: { select: { id: true, fullName: true, matricNumber: true } }, files: true }, orderBy: { submittedAt: 'desc' } });
    return ok(items);
  }
}
