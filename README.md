# Almonan Institute API — FULL Controllers/Services (NestJS + Prisma)

This project includes **implemented controllers/services** for all portal modules:
Auth, Courses, Enrollments, Payments (stubbed gateway calls), Learning, QnA, Quizzes, Uploads (presign stub), Assignments, Exams, Results, Certificates, Library, Bookstore, Cart, Orders, Staff, Admin, Support.

## Run
```bash
npm install
cp .env.example .env
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

API: http://localhost:4000/api/v1  
Swagger: http://localhost:4000/docs

## Notes
- **Payments** and **Uploads** are implemented with placeholder URLs. Replace with real Paystack/Flutterwave/Stripe SDK + webhook verification and S3/MinIO presigned URL logic.

## Production Upgrades (Added)
- Real payment SDK integration: **Stripe / Paystack / Flutterwave**
- Transaction verification endpoint: `POST /api/v1/payments/verify`
- Strong webhook signature validation (Stripe constructEvent, Paystack HMAC, Flutterwave verif-hash)
- Idempotency via `Idempotency-Key` header on `POST /api/v1/payments/intent`
- PDF Receipt: `GET /api/v1/payments/:reference/receipt`
- Auto-certificate issuing when enrollment progress hits 100% and (if exam exists) best exam score >= 60%

## Docker (Production)
```bash
docker compose -f docker-compose.prod.yml up --build
```
