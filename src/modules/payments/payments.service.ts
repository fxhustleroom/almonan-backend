import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import crypto from 'crypto';
import Stripe from 'stripe';

export type Gateway = 'stripe' | 'paystack' | 'flutterwave';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;

  constructor(private cfg: ConfigService) {
    const sk = this.cfg.get<string>('STRIPE_SECRET_KEY');
    this.stripe = new Stripe(sk || 'sk_test_placeholder', { apiVersion: "2023-10-16"});
  }

  getDefaultGateway(): Gateway {
    return (this.cfg.get<string>('DEFAULT_PAYMENT_GATEWAY', 'paystack') as Gateway);
  }

  normalizeGateway(gw?: string): Gateway {
    const g = (gw || this.getDefaultGateway()).toLowerCase();
    if (g === 'stripe' || g === 'paystack' || g === 'flutterwave') return g;
    return this.getDefaultGateway();
  }

  // Idempotency: stable reference from key
  deriveReferenceFromIdempotencyKey(key: string) {
    const h = crypto.createHash('sha256').update(key).digest('hex').slice(0, 20);
    return `ALM_IDEMP_${h}`;
  }

  // ---------- Stripe ----------
  async createStripeCheckout(params: {
    amount: number;
    currency: string;
    reference: string;
    successUrl: string;
    cancelUrl: string;
    email?: string;
  }) {
    const secret = this.cfg.get<string>('STRIPE_SECRET_KEY');
    if (!secret) throw new BadRequestException('Stripe is not configured');
    const unitAmount = Math.round(params.amount * 100);

    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: params.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: params.currency.toLowerCase(),
            unit_amount: unitAmount,
            product_data: { name: 'Almonan Institute Payment' },
          },
        },
      ],
      metadata: { reference: params.reference },
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
    });

    return session.url;
  }

  verifyStripeWebhook(rawBody: Buffer, signature: string) {
    const whsec = this.cfg.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!whsec) throw new BadRequestException('Stripe webhook secret not configured');
    return this.stripe.webhooks.constructEvent(rawBody, signature, whsec);
  }

  async verifyStripeCheckoutSession(sessionId: string) {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId);
    const paid = session.payment_status === 'paid';
    const reference = (session.metadata as any)?.reference;
    return { paid, reference, session };
  }

  // ---------- Paystack ----------
  async initPaystack(params: { amount: number; email: string; reference: string; callbackUrl?: string }) {
    const key = this.cfg.get<string>('PAYSTACK_SECRET_KEY');
    if (!key) throw new BadRequestException('Paystack is not configured');

    const res = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        amount: Math.round(params.amount * 100),
        email: params.email,
        reference: params.reference,
        callback_url: params.callbackUrl,
      },
      { headers: { Authorization: `Bearer ${key}` } },
    );

    return res.data?.data?.authorization_url as string;
  }

  verifyPaystackWebhook(rawBody: Buffer, signature?: string) {
    const key = this.cfg.get<string>('PAYSTACK_SECRET_KEY');
    if (!key || !signature) return false;
    const hash = crypto.createHmac('sha512', key).update(rawBody).digest('hex');
    return hash === signature;
  }

  async verifyPaystackTransaction(reference: string) {
    const key = this.cfg.get<string>('PAYSTACK_SECRET_KEY');
    if (!key) throw new BadRequestException('Paystack is not configured');
    const res = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const data = res.data?.data;
    return {
      paid: data?.status === 'success',
      reference: data?.reference,
      gatewayResponse: data,
    };
  }

  // ---------- Flutterwave ----------
  async verifyFlutterwaveTransaction(txId: string) {
    const key = this.cfg.get<string>('FLUTTERWAVE_SECRET_KEY');
    if (!key) throw new BadRequestException('Flutterwave is not configured');
    const res = await axios.get(`https://api.flutterwave.com/v3/transactions/${txId}/verify`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    const data = res.data?.data;
    return {
      paid: data?.status === 'successful',
      reference: data?.tx_ref,
      gatewayResponse: data,
    };
  }

  verifyFlutterwaveWebhook(hash?: string) {
    const expected = this.cfg.get<string>('FLUTTERWAVE_WEBHOOK_HASH');
    if (!expected || !hash) return false;
    return hash === expected;
  }
}
