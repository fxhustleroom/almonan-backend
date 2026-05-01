import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller()
export class OrdersController {
  constructor(private prisma: PrismaService) {}

  @Post('orders')
  async createOrder(@Req() req: any) {
    const userId = req.user.userId as string;
    const cart = await this.prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: true } } } });
    if (!cart || cart.items.length === 0) return ok({ error: 'Cart is empty' });

    const total = cart.items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
    const currency = cart.items[0]?.product?.currency ?? 'NGN';

    const order = await this.prisma.order.create({
      data: {
        userId,
        currency,
        total,
        items: { create: cart.items.map(i => ({ productId: i.productId, title: i.product.title, unitPrice: i.product.price, quantity: i.quantity })) },
      },
      include: { items: true },
    });

    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return ok(order);
  }

  @Get('orders/my')
  async myOrders(@Req() req: any) {
    const userId = req.user.userId as string;
    const items = await this.prisma.order.findMany({ where: { userId }, include: { items: true, payments: true }, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('orders/:orderId')
  async get(@Req() req: any, @Param('orderId') orderId: string) {
    const userId = req.user.userId as string;
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId }, include: { items: true, payments: true } });
    return ok(order);
  }
}
