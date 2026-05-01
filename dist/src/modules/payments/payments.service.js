"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = require("axios");
const crypto_1 = require("crypto");
const stripe_1 = require("stripe");
let PaymentsService = class PaymentsService {
    constructor(cfg) {
        this.cfg = cfg;
        const sk = this.cfg.get('STRIPE_SECRET_KEY');
        this.stripe = new stripe_1.default(sk || 'sk_test_placeholder', { apiVersion: "2023-10-16" });
    }
    getDefaultGateway() {
        return this.cfg.get('DEFAULT_PAYMENT_GATEWAY', 'paystack');
    }
    normalizeGateway(gw) {
        const g = (gw || this.getDefaultGateway()).toLowerCase();
        if (g === 'stripe' || g === 'paystack' || g === 'flutterwave')
            return g;
        return this.getDefaultGateway();
    }
    deriveReferenceFromIdempotencyKey(key) {
        const h = crypto_1.default.createHash('sha256').update(key).digest('hex').slice(0, 20);
        return `ALM_IDEMP_${h}`;
    }
    async createStripeCheckout(params) {
        const secret = this.cfg.get('STRIPE_SECRET_KEY');
        if (!secret)
            throw new common_1.BadRequestException('Stripe is not configured');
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
    verifyStripeWebhook(rawBody, signature) {
        const whsec = this.cfg.get('STRIPE_WEBHOOK_SECRET');
        if (!whsec)
            throw new common_1.BadRequestException('Stripe webhook secret not configured');
        return this.stripe.webhooks.constructEvent(rawBody, signature, whsec);
    }
    async verifyStripeCheckoutSession(sessionId) {
        const session = await this.stripe.checkout.sessions.retrieve(sessionId);
        const paid = session.payment_status === 'paid';
        const reference = session.metadata?.reference;
        return { paid, reference, session };
    }
    async initPaystack(params) {
        const key = this.cfg.get('PAYSTACK_SECRET_KEY');
        if (!key)
            throw new common_1.BadRequestException('Paystack is not configured');
        const res = await axios_1.default.post('https://api.paystack.co/transaction/initialize', {
            amount: Math.round(params.amount * 100),
            email: params.email,
            reference: params.reference,
            callback_url: params.callbackUrl,
        }, { headers: { Authorization: `Bearer ${key}` } });
        return res.data?.data?.authorization_url;
    }
    verifyPaystackWebhook(rawBody, signature) {
        const key = this.cfg.get('PAYSTACK_SECRET_KEY');
        if (!key || !signature)
            return false;
        const hash = crypto_1.default.createHmac('sha512', key).update(rawBody).digest('hex');
        return hash === signature;
    }
    async verifyPaystackTransaction(reference) {
        const key = this.cfg.get('PAYSTACK_SECRET_KEY');
        if (!key)
            throw new common_1.BadRequestException('Paystack is not configured');
        const res = await axios_1.default.get(`https://api.paystack.co/transaction/verify/${reference}`, {
            headers: { Authorization: `Bearer ${key}` },
        });
        const data = res.data?.data;
        return {
            paid: data?.status === 'success',
            reference: data?.reference,
            gatewayResponse: data,
        };
    }
    async verifyFlutterwaveTransaction(txId) {
        const key = this.cfg.get('FLUTTERWAVE_SECRET_KEY');
        if (!key)
            throw new common_1.BadRequestException('Flutterwave is not configured');
        const res = await axios_1.default.get(`https://api.flutterwave.com/v3/transactions/${txId}/verify`, {
            headers: { Authorization: `Bearer ${key}` },
        });
        const data = res.data?.data;
        return {
            paid: data?.status === 'successful',
            reference: data?.tx_ref,
            gatewayResponse: data,
        };
    }
    verifyFlutterwaveWebhook(hash) {
        const expected = this.cfg.get('FLUTTERWAVE_WEBHOOK_HASH');
        if (!expected || !hash)
            return false;
        return hash === expected;
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map