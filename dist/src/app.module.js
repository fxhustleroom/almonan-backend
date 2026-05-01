"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const prisma_module_1 = require("./modules/prisma/prisma.module");
const auth_module_1 = require("./modules/auth/auth.module");
const me_module_1 = require("./modules/me/me.module");
const public_module_1 = require("./modules/public/public.module");
const courses_module_1 = require("./modules/courses/courses.module");
const enrollments_module_1 = require("./modules/enrollments/enrollments.module");
const payments_module_1 = require("./modules/payments/payments.module");
const learning_module_1 = require("./modules/learning/learning.module");
const qna_module_1 = require("./modules/qna/qna.module");
const quizzes_module_1 = require("./modules/quizzes/quizzes.module");
const uploads_module_1 = require("./modules/uploads/uploads.module");
const assignments_module_1 = require("./modules/assignments/assignments.module");
const exams_module_1 = require("./modules/exams/exams.module");
const results_module_1 = require("./modules/results/results.module");
const certificates_module_1 = require("./modules/certificates/certificates.module");
const library_module_1 = require("./modules/library/library.module");
const bookstore_module_1 = require("./modules/bookstore/bookstore.module");
const cart_module_1 = require("./modules/cart/cart.module");
const orders_module_1 = require("./modules/orders/orders.module");
const staff_module_1 = require("./modules/staff/staff.module");
const admin_module_1 = require("./modules/admin/admin.module");
const support_module_1 = require("./modules/support/support.module");
const app_guards_1 = require("./app.guards");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            prisma_module_1.PrismaModule,
            auth_module_1.AuthModule,
            me_module_1.MeModule,
            public_module_1.PublicModule,
            courses_module_1.CoursesModule,
            enrollments_module_1.EnrollmentsModule,
            payments_module_1.PaymentsModule,
            learning_module_1.LearningModule,
            qna_module_1.QnaModule,
            quizzes_module_1.QuizzesModule,
            uploads_module_1.UploadsModule,
            assignments_module_1.AssignmentsModule,
            exams_module_1.ExamsModule,
            results_module_1.ResultsModule,
            certificates_module_1.CertificatesModule,
            library_module_1.LibraryModule,
            bookstore_module_1.BookstoreModule,
            cart_module_1.CartModule,
            orders_module_1.OrdersModule,
            staff_module_1.StaffModule,
            admin_module_1.AdminModule,
            support_module_1.SupportModule,
        ],
        providers: [...app_guards_1.AppGuards],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map