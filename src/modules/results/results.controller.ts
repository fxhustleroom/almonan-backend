import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

@ApiTags('Results')
@ApiBearerAuth()
@Controller()
export class ResultsController {
  constructor(private prisma: PrismaService) {}

  @Get('results/my')
  async my(@Req() req: any) {
    const userId = req.user.userId as string;
    const quizzes = await this.prisma.quizAttempt.findMany({ where: { userId, status: { in: ['SUBMITTED','GRADED'] } }, include: { quiz: true }, orderBy: { createdAt: 'desc' } });
    const exams = await this.prisma.examAttempt.findMany({ where: { userId, status: { in: ['SUBMITTED','GRADED'] } }, include: { exam: true }, orderBy: { createdAt: 'desc' } });
    return ok({ quizzes, exams });
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get('staff/results')
  async staffView(@Query('courseId') courseId?: string) {
    const whereQuiz: any = {};
    const whereExam: any = {};
    if (courseId) {
      whereQuiz.quiz = { module: { courseId } };
      whereExam.exam = { courseId };
    }
    const quizzes = await this.prisma.quizAttempt.findMany({ where: whereQuiz, include: { user: { select: { id: true, fullName: true, matricNumber: true } }, quiz: true } });
    const exams = await this.prisma.examAttempt.findMany({ where: whereExam, include: { user: { select: { id: true, fullName: true, matricNumber: true } }, exam: true } });
    return ok({ quizzes, exams });
  }
}
