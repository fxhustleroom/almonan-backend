import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CreateQuizQuestionDto {
  @IsString() text!: string;
  @IsOptional() @IsString() type?: string; // MCQ|SHORT
  @IsOptional() @IsArray() options?: string[];
  @IsOptional() @IsString() correctAnswer?: string;
  @IsInt() @Min(1) order!: number;
}
class CreateQuizDto {
  @IsString() moduleId!: string;
  @IsString() title!: string;
  @IsOptional() @IsInt() @Min(1) timeLimitMinutes?: number;
  @IsOptional() @IsInt() @Min(1) attemptsAllowed?: number;
  @IsOptional() @IsInt() @Min(0) passMarkPercent?: number;
  @IsOptional() @ValidateNested({ each: true }) @Type(() => CreateQuizQuestionDto) questions?: CreateQuizQuestionDto[];
}
class SubmitAnswerDto { @IsString() questionId!: string; @IsString() answer!: string; }

@ApiTags('Quizzes')
@ApiBearerAuth()
@Controller()
export class QuizzesController {
  constructor(private prisma: PrismaService) {}

  @Get('quizzes/:quizId')
  async getQuiz(@Param('quizId') quizId: string) {
    const quiz = await this.prisma.quiz.findUnique({ where: { id: quizId }, include: { questions: { orderBy: { order: 'asc' } } } });
    return ok(quiz);
  }

  @Post('quizzes/:quizId/attempts')
  async startAttempt(@Req() req: any, @Param('quizId') quizId: string) {
    const userId = req.user.userId as string;
    const attempt = await this.prisma.quizAttempt.create({ data: { quizId, userId, status: 'IN_PROGRESS' } });
    return ok(attempt);
  }

  @Patch('quizzes/attempts/:attemptId/answers')
  async saveAnswer(@Req() req: any, @Param('attemptId') attemptId: string, @Body() dto: SubmitAnswerDto) {
    const userId = req.user.userId as string;
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, userId } });
    if (!attempt) return ok({ error: 'Attempt not found' });
    const ans = await this.prisma.quizAttemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId: dto.questionId } },
      create: { attemptId, questionId: dto.questionId, answer: dto.answer },
      update: { answer: dto.answer },
    });
    return ok(ans);
  }

  @Post('quizzes/attempts/:attemptId/submit')
  async submit(@Req() req: any, @Param('attemptId') attemptId: string) {
    const userId = req.user.userId as string;
    const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, userId }, include: { quiz: { include: { questions: true } }, answers: true } });
    if (!attempt) return ok({ error: 'Attempt not found' });

    let correct = 0;
    const total = attempt.quiz.questions.length || 1;
    const map = new Map(attempt.answers.map(a => [a.questionId, a.answer]));
    for (const q of attempt.quiz.questions) {
      const a = map.get(q.id);
      if (q.correctAnswer && a != null && String(a).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) correct += 1;
    }
    const scorePercent = Math.round((correct / total) * 100);
    const updated = await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { status: 'SUBMITTED', submittedAt: new Date(), scorePercent } });
    return ok({ ...updated, scorePercent });
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Post('admin/quizzes')
  async createQuiz(@Body() dto: CreateQuizDto) {
    const quiz = await this.prisma.quiz.create({
      data: {
        moduleId: dto.moduleId,
        title: dto.title,
        timeLimitMinutes: dto.timeLimitMinutes ?? 10,
        attemptsAllowed: dto.attemptsAllowed ?? 1,
        passMarkPercent: dto.passMarkPercent ?? 60,
        questions: dto.questions ? { create: dto.questions.map(q => ({ text: q.text, type: (q.type ?? 'MCQ') as any, options: q.options ?? [], correctAnswer: q.correctAnswer, order: q.order })) } : undefined,
      },
      include: { questions: true },
    });
    return ok(quiz);
  }
}
