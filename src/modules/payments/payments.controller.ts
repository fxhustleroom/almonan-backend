import { Body, Controller, Get, Headers, Param, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Public } from '../../common/decorators/public.decorator';
import { PaymentsService, Gateway } from './payments.service';
import { ReceiptsService } from './receipts.service';
import { IsOptional, IsString } from 'class-validator';
import type { Response } from 'express';

class CreatePaymentIntentDto {
  @IsString() purpose!: 'enrollment' | 'order';
  @IsString() itemId!: string;
  @IsOptional() @IsString() gateway?: Gateway;
  @IsOptional() @IsString() callbackUrl?: string;

  // Stripe (recommended to provide)
  @IsOptional() @IsString() successUrl?: string;
  @IsOptional() @IsString() cancelUrl?: string;
}

class VerifyPaymentDto {
  @IsString() gateway!: Gateway;
  @IsOptional() @IsString() reference?: string; // paystack
  @IsOptional() @IsString() stripeSessionId?: string;
  @IsOptional() @IsString() flutterwaveTransactionId?: string;
}

@ApiTags('Payments')
@ApiBearerAuth()
@Controller()
export class PaymentsController {
  private receipts = new ReceiptsService();

  constructor(private prisma: PrismaService, private pay: PaymentsService) {}

  @Post('payments/intent')
  async createIntent(
    @Req() req: any,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreatePaymentIntentDto,
  ) {
    const userId = req.user.userId as string;
    const gateway = this.pay.normalizeGateway(dto.gateway);

    let amount = 0;
    let currency = 'NGN';
    let enrollmentId: string | undefined;
    let orderId: string | undefined;
    let email: string | undefined;

    if (dto.purpose === 'enrollment') {
      const enrollment = await this.prisma.enrollment.findFirst({
        where: { id: dto.itemId, userId },
        include: { course: true, user: true },
      });
      if (!enrollment) return ok({ error: 'Enrollment not found' });
      amount = enrollment.course.price;
      currency = enrollment.course.currency;
      enrollmentId = enrollment.id;
      email = enrollment.user.email ?? undefined;
    } else {
      const order = await this.prisma.order.findFirst({ where: { id: dto.itemId, userId }, include: { user: true } });
      if (!order) return ok({ error: 'Order not found' });
      amount = order.total;
      currency = order.currency;
      orderId = order.id;
      email = order.user.email ?? undefined;
    }

    const reference = idempotencyKey
      ? this.pay.deriveReferenceFromIdempotencyKey(`${userId}:${dto.purpose}:${dto.itemId}:${idempotencyKey}`)
      : `ALM_${Date.now()}_${Math.random().toString(16).slice(2)}`;

    const payment = await this.prisma.payment.upsert({
      where: { reference },
      create: { userId, gateway: gateway as any, amount, currency, reference, enrollmentId, orderId, status: 'pending' },
      update: { gateway: gateway as any, amount, currency, enrollmentId, orderId },
    });

    let authorizationUrl: string | null = null;

    if (gateway === 'stripe') {
      const successUrl = dto.successUrl ?? dto.callbackUrl ?? 'https://example.com/success';
      const cancelUrl = dto.cancelUrl ?? 'https://example.com/cancel';
      authorizationUrl = await this.pay.createStripeCheckout({
        amount,
        currency,
        reference: payment.reference,
        successUrl,
        cancelUrl,
        email,
      });
    }

    if (gateway === 'paystack') {
      if (!email) return ok({ error: 'Email is required for Paystack payments' });
      authorizationUrl = await this.pay.initPaystack({
        amount,
        email,
        reference: payment.reference,
        callbackUrl: dto.callbackUrl,
      });
    }

    if (gateway === 'flutterwave') {
      // Flutterwave FE flow varies; we return the tx_ref/reference for FE to use in their hosted payment setup.
      authorizationUrl = dto.callbackUrl ?? null;
    }

    return ok({ payment, checkout: { gateway, reference: payment.reference, authorizationUrl } });
  }

  @Post('payments/verify')
  async verify(@Req() req: any, @Body() dto: VerifyPaymentDto) {
    const userId = req.user.userId as string;
    const gateway = this.pay.normalizeGateway(dto.gateway);

    let paid = false;
    let reference: string | undefined;

    if (gateway === 'paystack') {
      if (!dto.reference) return ok({ error: 'reference is required for paystack verification' });
      const v = await this.pay.verifyPaystackTransaction(dto.reference);
      paid = v.paid;
      reference = v.reference;
    }

    if (gateway === 'flutterwave') {
      if (!dto.flutterwaveTransactionId) return ok({ error: 'flutterwaveTransactionId is required' });
      const v = await this.pay.verifyFlutterwaveTransaction(dto.flutterwaveTransactionId);
      paid = v.paid;
      reference = v.reference;
    }

    if (gateway === 'stripe') {
      if (!dto.stripeSessionId) return ok({ error: 'stripeSessionId is required' });
      const v = await this.pay.verifyStripeCheckoutSession(dto.stripeSessionId);
      paid = v.paid;
      reference = v.reference;
    }

    if (!reference) return ok({ verified: false, paid: false });

    // Ensure payment belongs to user
    const payment = await this.prisma.payment.findFirst({ where: { reference, userId } });
    if (!payment) return ok({ verified: false, paid: false });

    if (paid) await this.markPaid(reference);
    const updated = await this.prisma.payment.findUnique({ where: { reference } });
    return ok({ verified: true, paid, payment: updated });
  }

  @Get('payments/my')
  async myPayments(@Req() req: any, @Query('status') status?: string) {
    const userId = req.user.userId as string;
    const where: any = { userId };
    if (status) where.status = status;
    const items = await this.prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' } });
    return ok(items);
  }

  @Get('payments/:reference/receipt')
  async receipt(@Req() req: any, @Param('reference') reference: string, @Res() res: Response) {
    const userId = req.user.userId as string;
    const payment = await this.prisma.payment.findFirst({
      where: { reference, userId },
      include: { user: true, enrollment: { include: { course: true } }, order: { include: { items: true } } },
    });
    if (!payment) return res.status(404).json({ success: false });

    const purpose = payment.enrollmentId ? 'Course Enrollment' : 'Bookstore Order';
    const itemLabel = payment.enrollment?.course?.title ?? `Order ${payment.orderId}`;
    const receiptNo = `ALM-RCPT-${payment.createdAt.getFullYear()}-${payment.reference.slice(-8)}`;

    const pdf = await this.receipts.createReceiptPdf({
      receiptNo,
      issuedAt: new Date(),
      payerName: payment.user.fullName,
      payerEmail: payment.user.email,
      reference: payment.reference,
      amount: payment.amount,
      currency: payment.currency,
      purpose,
      itemLabel,
      status: payment.status,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${receiptNo}.pdf"`);
    return res.send(pdf);
  }

  // ---------------- Webhooks ----------------

  @Public()
  @Post('webhooks/paystack')
  async paystackWebhook(@Req() req: any, @Headers('x-paystack-signature') sig?: string) {
    const valid = this.pay.verifyPaystackWebhook(req.rawBody, sig);
    if (!valid) return { received: true, verified: false };

    const event = req.body;
    if (event?.event === 'charge.success') {
      const reference = event?.data?.reference;
      if (reference) await this.markPaid(reference);
    }
    return { received: true, verified: true };
  }

  @Public()
  @Post('webhooks/flutterwave')
  async flutterwaveWebhook(@Req() req: any, @Headers('verif-hash') hash?: string) {
    const valid = this.pay.verifyFlutterwaveWebhook(hash);
    if (!valid) return { received: true, verified: false };

    const event = req.body;
    const reference = event?.data?.tx_ref;
    const status = event?.data?.status;
    if (reference && (status === 'successful' || status === 'success')) await this.markPaid(reference);
    return { received: true, verified: true };
  }

  @Public()
  @Post('webhooks/stripe')
  async stripeWebhook(@Req() req: any, @Headers('stripe-signature') sig?: string) {
    if (!sig) return { received: true, verified: false };
    const event = this.pay.verifyStripeWebhook(req.rawBody, sig);

    if (event.type === 'checkout.session.completed') {
      const session: any = event.data.object;
      const reference = session?.metadata?.reference;
      if (reference) await this.markPaid(reference);
    }
    if (event.type === 'payment_intent.succeeded') {
      const pi: any = event.data.object;
      const reference = pi?.metadata?.reference;
      if (reference) await this.markPaid(reference);
    }
    return { received: true, verified: true };
  }

  // Idempotent: only transition pending -> paid once
  private async markPaid(reference: string) {
    const updated = await this.prisma.payment.updateMany({
      where: { reference, status: 'pending' },
      data: { status: 'paid' },
    });
    if (updated.count === 0) return;

    const payment = await this.prisma.payment.findUnique({ where: { reference } });
    if (!payment) return;

    if (payment.enrollmentId) {
      await this.prisma.enrollment.update({ where: { id: payment.enrollmentId }, data: { status: 'ACTIVE' } });
    }
    if (payment.orderId) {
      await this.prisma.order.update({ where: { id: payment.orderId }, data: { status: 'paid' } });
    }
  }
}
