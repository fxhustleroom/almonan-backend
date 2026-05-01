import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class CreateLessonDto {
  @IsString() title!: string;
  @IsString() type!: string; // VIDEO|PDF|TEXT
  @IsString() contentUrl!: string;
  @IsOptional() @IsInt() @Min(0) durationMinutes?: number;
  @IsOptional() @IsBoolean() published?: boolean;
  @IsInt() @Min(1) order!: number;
}
class CreateModuleDto {
  @IsString() title!: string;
  @IsInt() @Min(1) order!: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateLessonDto) lessons?: CreateLessonDto[];
}
class CreateCourseDto {
  @IsString() title!: string;
  @IsString() description!: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsInt() @Min(0) price?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsBoolean() isFree?: boolean;
  @IsOptional() @IsBoolean() published?: boolean;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CreateModuleDto) modules?: CreateModuleDto[];
}
class UpdateCourseDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsInt() @Min(0) price?: number;
  @IsOptional() @IsString() currency?: string;
  @IsOptional() @IsBoolean() isFree?: boolean;
  @IsOptional() @IsBoolean() published?: boolean;
}

@ApiTags('Courses')
@ApiBearerAuth()
@Controller()
export class CoursesController {
  constructor(private prisma: PrismaService) {}

  @Get('courses')
  async listCourses(@Query('q') q?: string) {
    const where: any = {};
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.course.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('courses/:courseId')
  async courseDetails(@Param('courseId') courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { modules: { orderBy: { order: 'asc' }, include: { lessons: { orderBy: { order: 'asc' } } } } },
    });
    return ok(course);
  }

  // Staff/Admin course management
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Post('admin/courses')
  async createCourse(@Req() req: any, @Body() dto: CreateCourseDto) {
    const userId = req.user.userId as string;
    // Assign instructor if staff
    const staff = await this.prisma.staffProfile.findUnique({ where: { userId } }).catch(() => null);
    const course = await this.prisma.course.create({
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        level: dto.level,
        price: dto.price ?? 0,
        currency: dto.currency ?? 'NGN',
        isFree: dto.isFree ?? (dto.price ? dto.price === 0 : false),
        published: dto.published ?? false,
        instructorId: staff?.id ?? undefined,
        modules: dto.modules ? {
          create: dto.modules.map(m => ({
            title: m.title,
            order: m.order,
            lessons: m.lessons ? { create: m.lessons.map(l => ({ title: l.title, type: l.type as any, contentUrl: l.contentUrl, durationMinutes: l.durationMinutes, published: l.published ?? false, order: l.order })) } : undefined,
          })),
        } : undefined,
      },
      include: { modules: { include: { lessons: true } } },
    });
    return ok(course);
  }

  @Roles(UserRole.STAFF, UserRole.ADMIN)
  @Patch('admin/courses/:courseId')
  async updateCourse(@Param('courseId') courseId: string, @Body() dto: UpdateCourseDto) {
    const course = await this.prisma.course.update({ where: { id: courseId }, data: dto });
    return ok(course);
  }

  @Roles(UserRole.ADMIN)
  @Delete('admin/courses/:courseId')
  async deleteCourse(@Param('courseId') courseId: string) {
    await this.prisma.course.delete({ where: { id: courseId } });
    return ok({ deleted: true });
  }
}
