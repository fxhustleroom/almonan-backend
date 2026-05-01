import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

class CreateProductDto {
  @IsString() title!: string;
  @IsString() author!: string;
  @IsOptional() @IsString() description?: string;
  @IsInt() @Min(0) price!: number;
  @IsOptional() @IsString() currency?: string;
  @IsString() fileUrl!: string;
  @IsOptional() @IsString() coverUrl?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

@ApiTags('Bookstore')
@ApiBearerAuth()
@Controller()
export class BookstoreController {
  constructor(private prisma: PrismaService) {}

  @Get('store/products')
  async list(@Query('q') q?: string) {
    const where: any = { active: true };
    if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { author: { contains: q, mode: 'insensitive' } }];
    const items = await this.prisma.storeProduct.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('store/products/:productId')
  async get(@Param('productId') productId: string) {
    const item = await this.prisma.storeProduct.findUnique({ where: { id: productId } });
    return ok(item);
  }

  @Roles(UserRole.ADMIN)
  @Post('admin/store/products')
  async create(@Body() dto: CreateProductDto) {
    const item = await this.prisma.storeProduct.create({ data: { ...dto, currency: dto.currency ?? 'NGN', active: dto.active ?? true } as any });
    return ok(item);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/store/products/:productId')
  async update(@Param('productId') productId: string, @Body() dto: Partial<CreateProductDto>) {
    const item = await this.prisma.storeProduct.update({ where: { id: productId }, data: dto as any });
    return ok(item);
  }
}
