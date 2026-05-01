import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CreateExamQuestionDto {
  @IsString() text!: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsArray() options?: string[];
  @IsOptional() @IsString() correctAnswer?: string;
  @IsInt() @Min(1) order!: number;
}
class CreateExamDto {
  @IsString() courseId!: string;
  @IsString() title!: string;
  @IsOptional() @IsString() scheduledAt?: string;
  @IsOptional() @IsInt() @Min(1) durationMinutes?: number;
  @IsOptional() @ValidateNested({ each: true }) @Type(() => CreateExamQuestionDto) questions?: CreateExamQuestionDto[];
}
class SaveAnswerDto { @IsString() questionId!: string; @IsString() answer!: string; }

@ApiTags('Exams')
@ApiBearerAuth()
@Controller()
export class ExamsController {
  constructor(private prisma: PrismaService) {}

  @Get('exams/:examId')
  async getExam(@Param('examId') examId: string) {
    const exam = await this.prisma.exam.findUnique({ where: { id: examId }, include: { questions: { orderBy: { order: 'asc' } } } });
    return ok(exam);
  }

  @Post('exams/:examId/attempts')
  async start(@Req() req: any, @Param('examId') examId: string) {
    const userId = req.user.userId as string;
    const exam = await this.prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) return ok({ error: 'Exam not found' });
    const enrollment = await this.prisma.enrollment.findFirst({ where: { userId, courseId: exam.courseId, status: 'ACTIVE' } });
    if (!enrollment) return ok({ error: 'Not enrolled or inactive' });
    const attempt = await this.prisma.examAttempt.create({ data: { examId, userId, status: 'IN_PROGRESS' } });
    return ok(attempt);
  }

  @Patch('exams/attempts/:attemptId/answers')
  async saveAnswer(@Req() req: any, @Param('attemptId') attemptId: string, @Body() dto: SaveAnswerDto) {
    const userId = req.user.userId as string;
    const attempt = await this.prisma.examAttempt.findFirst({ where: { id: attemptId, userId } });
    if (!attempt) return ok({ error: 'Attempt not found' });
    const ans = await this.prisma.examAttemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId: dto.questionId } },
      create: { attemptId, questionId: dto.questionId, answer: dto.answer },
      update: { answer: dto.answer },
    });
    return ok(ans);
  }

  @Post('exams/attempts/:attemptId/submit')
  async submit(@Req() req: any, @Param('attemptId') attemptId: string) {
    const userId = req.user.userId as string;
    const attempt = await this.prisma.examAttempt.findFirst({ where: { id: attemptId, userId }, include: { exam: { include: { questions: true } }, answers: true } });
    if (!attempt) return ok({ error: 'Attempt not found' });

    let correct = 0;
    const total = attempt.exam.questions.length || 1;
    const map = new Map(attempt.answers.map(a => [a.questionId, a.answer]));
    for (const q of attempt.exam.questions) {
      const a = map.get(q.id);
      if (q.correctAnswer && a != null && String(a).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) correct += 1;
    }
    const scorePercent = Math.round((correct / total) * 100);
    const updated = await this.prisma.examAttempt.update({ where: { id: attemptId }, data: { status: 'SUBMITTED', submittedAt: new Date(), scorePercent } });
    return ok(updated);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Post('admin/exams')
  async create(@Body() dto: CreateExamDto) {
    const exam = await this.prisma.exam.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        durationMinutes: dto.durationMinutes ?? 60,
        questions: dto.questions ? { create: dto.questions.map(q => ({ text: q.text, type: (q.type ?? 'MCQ') as any, options: q.options ?? [], correctAnswer: q.correctAnswer, order: q.order })) } : undefined,
      },
      include: { questions: true },
    });
    return ok(exam);
  }
}
