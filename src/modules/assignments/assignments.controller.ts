import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

class CreateAssignmentDto {
  @IsString() courseId!: string;
  @IsString() title!: string;
  @IsString() instructions!: string;
  @IsOptional() @IsString() dueDate?: string;
}
class SubmitFileDto { @IsString() url!: string; @IsString() mimeType!: string; }
class SubmitAssignmentDto { @IsOptional() @IsString() notes?: string; @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SubmitFileDto) files?: SubmitFileDto[]; }
class GradeDto { @IsString() submissionId!: string; @IsOptional() score?: number; @IsOptional() @IsString() feedback?: string; }

@ApiTags('Assignments')
@ApiBearerAuth()
@Controller()
export class AssignmentsController {
  constructor(private prisma: PrismaService) {}

  @Get('assignments/my')
  async mySubmissions(@Req() req: any) {
    const userId = req.user.userId as string;
    const items = await this.prisma.assignmentSubmission.findMany({ where: { userId }, include: { assignment: true, files: true }, orderBy: { updatedAt: 'desc' } });
    return ok(items);
  }

  @Post('assignments/:assignmentId/submit')
  async submit(@Req() req: any, @Param('assignmentId') assignmentId: string, @Body() dto: SubmitAssignmentDto) {
    const userId = req.user.userId as string;
    const submission = await this.prisma.assignmentSubmission.upsert({
      where: { assignmentId_userId: { assignmentId, userId } },
      create: { assignmentId, userId, notes: dto.notes, files: dto.files ? { create: dto.files } : undefined },
      update: { notes: dto.notes, files: dto.files ? { deleteMany: {}, create: dto.files } : undefined, updatedAt: new Date() },
      include: { files: true },
    });
    return ok(submission);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Post('admin/assignments')
  async create(@Body() dto: CreateAssignmentDto) {
    const assignment = await this.prisma.assignment.create({ data: { courseId: dto.courseId, title: dto.title, instructions: dto.instructions, dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined } });
    return ok(assignment);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Post('staff/assignments/grade')
  async grade(@Body() dto: GradeDto) {
    const updated = await this.prisma.assignmentSubmission.update({ where: { id: dto.submissionId }, data: { score: dto.score ?? undefined, feedback: dto.feedback ?? undefined } });
    return ok(updated);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Get('staff/assignments/:assignmentId/submissions')
  async listSubmissions(@Param('assignmentId') assignmentId: string) {
    const items = await this.prisma.assignmentSubmission.findMany({ where: { assignmentId }, include: { user: { select: { id: true, fullName: true, matricNumber: true } }, files: true }, orderBy: { submittedAt: 'desc' } });
    return ok(items);
  }
}
