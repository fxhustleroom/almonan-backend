import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { MeModule } from './modules/me/me.module';
import { PublicModule } from './modules/public/public.module';
import { CoursesModule } from './modules/courses/courses.module';
import { EnrollmentsModule } from './modules/enrollments/enrollments.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { LearningModule } from './modules/learning/learning.module';
import { QnaModule } from './modules/qna/qna.module';
import { QuizzesModule } from './modules/quizzes/quizzes.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { AssignmentsModule } from './modules/assignments/assignments.module';
import { ExamsModule } from './modules/exams/exams.module';
import { ResultsModule } from './modules/results/results.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { LibraryModule } from './modules/library/library.module';
import { BookstoreModule } from './modules/bookstore/bookstore.module';
import { CartModule } from './modules/cart/cart.module';
import { OrdersModule } from './modules/orders/orders.module';
import { StaffModule } from './modules/staff/staff.module';
import { AdminModule } from './modules/admin/admin.module';
import { SupportModule } from './modules/support/support.module';
import { AppGuards } from './app.guards';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    MeModule,
    PublicModule,
    CoursesModule,
    EnrollmentsModule,
    PaymentsModule,
    LearningModule,
    QnaModule,
    QuizzesModule,
    UploadsModule,
    AssignmentsModule,
    ExamsModule,
    ResultsModule,
    CertificatesModule,
    LibraryModule,
    BookstoreModule,
    CartModule,
    OrdersModule,
    StaffModule,
    AdminModule,
    SupportModule,
  ],
  providers: [...AppGuards],
})
export class AppModule {}
