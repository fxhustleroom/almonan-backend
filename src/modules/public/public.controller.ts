import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Public')
@Controller()
export class PublicController {
  constructor(private prisma: PrismaService) {}

  @Public()
  @Get('health')
  health() { return ok({ status: 'ok' }); }

  @Public()
  @Get('public/home')
  home() {
    return ok({
      brand: { name: 'Almonan Institute', tagline: 'Learn online, excel offline.' },
      sections: ['Hero', 'Featured Courses', 'Library', 'Bookstore', 'Testimonials', 'FAQ'],
    });
  }

  @Public()
  @Get('public/courses')
  async listCourses(@Query('q') q?: string, @Query('category') category?: string) {
    const where: any = { published: true };
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }];
    if (category) where.category = category;
    const items = await this.prisma.course.findMany({ where, orderBy: { createdAt: 'desc' }, select: { id: true, title: true, description: true, price: true, currency: true, isFree: true, category: true, level: true, published: true } });
    return ok(items);
  }

  @Public()
  @Get('public/books/library')
  async library(@Query('q') q?: string) {
    const where: any = { published: true, visibility: { in: ['library', 'both'] } };
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { author: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.libraryBook.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Public()
  @Get('public/books/store')
  async store(@Query('q') q?: string) {
    const where: any = { active: true };
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { author: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.storeProduct.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }
}
