import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

class CreateBookDto {
  @IsString() title!: string;
  @IsString() author!: string;
  @IsString() type!: 'free'|'paid';
  @IsOptional() @IsInt() @Min(0) price?: number;
  @IsOptional() @IsString() currency?: string;
  @IsString() visibility!: 'library'|'bookstore'|'both';
  @IsString() fileUrl!: string;
  @IsOptional() @IsString() coverUrl?: string;
  @IsOptional() @IsBoolean() published?: boolean;
}

@ApiTags('Library')
@ApiBearerAuth()
@Controller()
export class LibraryController {
  constructor(private prisma: PrismaService) {}

  @Get('library/books')
  async list(@Query('q') q?: string) {
    const where: any = { published: true };
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { author: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.libraryBook.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('library/books/:bookId')
  async get(@Param('bookId') bookId: string) {
    const book = await this.prisma.libraryBook.findUnique({ where: { id: bookId } });
    return ok(book);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/library/books')
  async create(@Body() dto: CreateBookDto) {
    const b = await this.prisma.libraryBook.create({ data: { ...dto, currency: dto.currency ?? 'NGN', price: dto.type === 'paid' ? (dto.price ?? 0) : null, published: dto.published ?? true } as any });
    return ok(b);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/library/books/:bookId')
  async update(@Param('bookId') bookId: string, @Body() dto: Partial<CreateBookDto>) {
    const b = await this.prisma.libraryBook.update({ where: { id: bookId }, data: dto as any });
    return ok(b);
  }
}
