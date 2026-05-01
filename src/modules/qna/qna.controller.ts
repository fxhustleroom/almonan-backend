import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { IsOptional, IsString } from 'class-validator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

class CreateThreadDto { @IsString() moduleId!: string; @IsString() question!: string; }
class CreateAnswerDto { @IsString() answer!: string; }
class UpdateStatusDto { @IsString() status!: string; }

@ApiTags('QnA')
@ApiBearerAuth()
@Controller()
export class QnaController {
  constructor(private prisma: PrismaService) {}

  @Get('qna/threads')
  async list(@Query('moduleId') moduleId?: string) {
    const where: any = {};
    if (moduleId) where.moduleId = moduleId;
    const threads = await this.prisma.qnaThread.findMany({
      where,
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      include: { askedBy: { select: { id: true, fullName: true, role: true } }, answers: { include: { postedBy: { select: { id: true, fullName: true, role: true } } }, orderBy: { createdAt: 'asc' } } },
    });
    return ok(threads);
  }

  @Post('qna/threads')
  async createThread(@Req() req: any, @Body() dto: CreateThreadDto) {
    const userId = req.user.userId as string;
    const thread = await this.prisma.qnaThread.create({ data: { moduleId: dto.moduleId, askedById: userId, question: dto.question } });
    return ok(thread);
  }

  @Post('qna/threads/:threadId/answers')
  async answer(@Req() req: any, @Param('threadId') threadId: string, @Body() dto: CreateAnswerDto) {
    const userId = req.user.userId as string;
    const a = await this.prisma.qnaAnswer.create({ data: { threadId, postedById: userId, answer: dto.answer } });
    await this.prisma.qnaThread.update({ where: { id: threadId }, data: { status: 'ANSWERED' } });
    return ok(a);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Patch('admin/qna/threads/:threadId/status')
  async setStatus(@Param('threadId') threadId: string, @Body() dto: UpdateStatusDto) {
    const t = await this.prisma.qnaThread.update({ where: { id: threadId }, data: { status: dto.status as any } });
    return ok(t);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Patch('admin/qna/threads/:threadId/pin')
  async pin(@Param('threadId') threadId: string) {
    const t = await this.prisma.qnaThread.update({ where: { id: threadId }, data: { pinned: true } });
    return ok(t);
  }
}
