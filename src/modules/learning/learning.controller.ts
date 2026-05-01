import { Controller, Get, Param, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';

@ApiTags('Learning')
@ApiBearerAuth()
@Controller()
export class LearningController {
  constructor(private prisma: PrismaService) {}

  @Get('learning/courses/:courseId/outline')
  async outline(@Req() req: any, @Param('courseId') courseId: string) {
    const userId = req.user.userId as string;
    const enrollment = await this.prisma.enrollment.findFirst({ where: { userId, courseId, status: 'ACTIVE' } });
    if (!enrollment) return ok({ error: 'Not enrolled or inactive' });
    const modules = await this.prisma.module.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
      include: {
        lessons: { orderBy: { order: 'asc' } },
        quizzes: true,
        qnaThreads: { take: 5, orderBy: { createdAt: 'desc' } },
      },
    });
    return ok({ courseId, modules });
  }

  @Get('learning/modules/:moduleId')
  async module(@Req() req: any, @Param('moduleId') moduleId: string) {
    const userId = req.user.userId as string;
    const mod = await this.prisma.module.findUnique({
      where: { id: moduleId },
      include: { course: true, lessons: { orderBy: { order: 'asc' } }, quizzes: true },
    });
    if (!mod) return ok(null);
    const enrollment = await this.prisma.enrollment.findFirst({ where: { userId, courseId: mod.courseId, status: 'ACTIVE' } });
    if (!enrollment) return ok({ error: 'Not enrolled or inactive' });
    return ok(mod);
  }

  @Patch('learning/enrollments/:enrollmentId/progress')
  async updateProgress(@Req() req: any, @Param('enrollmentId') enrollmentId: string) {
    const userId = req.user.userId as string;
    const enr = await this.prisma.enrollment.findFirst({ where: { id: enrollmentId, userId }, include: { course: true } });
    if (!enr) return ok({ error: 'Enrollment not found' });

    const next = Math.min(100, (enr.progressPercent ?? 0) + 5);
    const updated = await this.prisma.enrollment.update({ where: { id: enrollmentId }, data: { progressPercent: next } });

    const cert = next >= 100 ? await this.issueCertificateIfComplete(enr.courseId, userId) : null;
    return ok({ enrollment: updated, certificateIssued: !!cert, certificate: cert });
  }

  private async issueCertificateIfComplete(courseId: string, userId: string) {
    const enrollment = await this.prisma.enrollment.findFirst({ where: { courseId, userId, status: 'ACTIVE' } });
    if (!enrollment) return null;

    // If an exam exists, require best submitted/graded score >= 60
    const exam = await this.prisma.exam.findFirst({ where: { courseId } });
    if (exam) {
      const best = await this.prisma.examAttempt.findFirst({
        where: { examId: exam.id, userId, status: { in: ['SUBMITTED', 'GRADED'] } },
        orderBy: { scorePercent: 'desc' },
      });
      if (!best || (best.scorePercent ?? 0) < 60) return null;
    }

    const code = `ALM-CERT-${Date.now()}-${Math.random().toString(16).slice(2).toUpperCase()}`;
    const cert = await this.prisma.certificate.upsert({
      where: { courseId_userId: { courseId, userId } },
      create: { courseId, userId, code, pdfUrl: null },
      update: {},
    });
    return cert;
  }
}
