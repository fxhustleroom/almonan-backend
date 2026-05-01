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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LearningController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const prisma_service_1 = require("../prisma/prisma.service");
const envelope_1 = require("../../common/envelope");
let LearningController = class LearningController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async outline(req, courseId) {
        const userId = req.user.userId;
        const enrollment = await this.prisma.enrollment.findFirst({ where: { userId, courseId, status: 'ACTIVE' } });
        if (!enrollment)
            return (0, envelope_1.ok)({ error: 'Not enrolled or inactive' });
        const modules = await this.prisma.module.findMany({
            where: { courseId },
            orderBy: { order: 'asc' },
            include: {
                lessons: { orderBy: { order: 'asc' } },
                quizzes: true,
                qnaThreads: { take: 5, orderBy: { createdAt: 'desc' } },
            },
        });
        return (0, envelope_1.ok)({ courseId, modules });
    }
    async module(req, moduleId) {
        const userId = req.user.userId;
        const mod = await this.prisma.module.findUnique({
            where: { id: moduleId },
            include: { course: true, lessons: { orderBy: { order: 'asc' } }, quizzes: true },
        });
        if (!mod)
            return (0, envelope_1.ok)(null);
        const enrollment = await this.prisma.enrollment.findFirst({ where: { userId, courseId: mod.courseId, status: 'ACTIVE' } });
        if (!enrollment)
            return (0, envelope_1.ok)({ error: 'Not enrolled or inactive' });
        return (0, envelope_1.ok)(mod);
    }
    async updateProgress(req, enrollmentId) {
        const userId = req.user.userId;
        const enr = await this.prisma.enrollment.findFirst({ where: { id: enrollmentId, userId }, include: { course: true } });
        if (!enr)
            return (0, envelope_1.ok)({ error: 'Enrollment not found' });
        const next = Math.min(100, (enr.progressPercent ?? 0) + 5);
        const updated = await this.prisma.enrollment.update({ where: { id: enrollmentId }, data: { progressPercent: next } });
        const cert = next >= 100 ? await this.issueCertificateIfComplete(enr.courseId, userId) : null;
        return (0, envelope_1.ok)({ enrollment: updated, certificateIssued: !!cert, certificate: cert });
    }
    async issueCertificateIfComplete(courseId, userId) {
        const enrollment = await this.prisma.enrollment.findFirst({ where: { courseId, userId, status: 'ACTIVE' } });
        if (!enrollment)
            return null;
        const exam = await this.prisma.exam.findFirst({ where: { courseId } });
        if (exam) {
            const best = await this.prisma.examAttempt.findFirst({
                where: { examId: exam.id, userId, status: { in: ['SUBMITTED', 'GRADED'] } },
                orderBy: { scorePercent: 'desc' },
            });
            if (!best || (best.scorePercent ?? 0) < 60)
                return null;
        }
        const code = `ALM-CERT-${Date.now()}-${Math.random().toString(16).slice(2).toUpperCase()}`;
        const cert = await this.prisma.certificate.upsert({
            where: { courseId_userId: { courseId, userId } },
            create: { courseId, userId, code, pdfUrl: null },
            update: {},
        });
        return cert;
    }
};
exports.LearningController = LearningController;
__decorate([
    (0, common_1.Get)('learning/courses/:courseId/outline'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('courseId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], LearningController.prototype, "outline", null);
__decorate([
    (0, common_1.Get)('learning/modules/:moduleId'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('moduleId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], LearningController.prototype, "module", null);
__decorate([
    (0, common_1.Patch)('learning/enrollments/:enrollmentId/progress'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('enrollmentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], LearningController.prototype, "updateProgress", null);
exports.LearningController = LearningController = __decorate([
    (0, swagger_1.ApiTags)('Learning'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], LearningController);
//# sourceMappingURL=learning.controller.js.map