import { Body, Controller, Delete, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

class AddItemDto { @IsString() productId!: string; @IsOptional() @IsInt() @Min(1) quantity?: number; }

@ApiTags('Cart')
@ApiBearerAuth()
@Controller('cart')
export class CartController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async get(@Req() req: any) {
    const userId = req.user.userId as string;
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: { include: { product: true } } } });
    return ok(cart);
  }

  @Post('items')
  async add(@Req() req: any, @Body() dto: AddItemDto) {
    const userId = req.user.userId as string;
    const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const item = await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: dto.productId } },
      create: { cartId: cart.id, productId: dto.productId, quantity: dto.quantity ?? 1 },
      update: { quantity: dto.quantity ?? 1 },
    });
    return ok(item);
  }

  @Delete('items/:productId')
  async remove(@Req() req: any, @Param('productId') productId: string) {
    const userId = req.user.userId as string;
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) return ok({ removed: true });
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
    return ok({ removed: true });
  }

  @Post('clear')
  async clear(@Req() req: any) {
    const userId = req.user.userId as string;
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return ok({ cleared: true });
  }
}
