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
exports.QuizzesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const prisma_service_1 = require("../prisma/prisma.service");
const envelope_1 = require("../../common/envelope");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_1 = require("../../common/roles");
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class CreateQuizQuestionDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizQuestionDto.prototype, "text", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizQuestionDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateQuizQuestionDto.prototype, "options", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizQuestionDto.prototype, "correctAnswer", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateQuizQuestionDto.prototype, "order", void 0);
class CreateQuizDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizDto.prototype, "moduleId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateQuizDto.prototype, "timeLimitMinutes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateQuizDto.prototype, "attemptsAllowed", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateQuizDto.prototype, "passMarkPercent", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => CreateQuizQuestionDto),
    __metadata("design:type", Array)
], CreateQuizDto.prototype, "questions", void 0);
class SubmitAnswerDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitAnswerDto.prototype, "questionId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitAnswerDto.prototype, "answer", void 0);
let QuizzesController = class QuizzesController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getQuiz(quizId) {
        const quiz = await this.prisma.quiz.findUnique({ where: { id: quizId }, include: { questions: { orderBy: { order: 'asc' } } } });
        return (0, envelope_1.ok)(quiz);
    }
    async startAttempt(req, quizId) {
        const userId = req.user.userId;
        const attempt = await this.prisma.quizAttempt.create({ data: { quizId, userId, status: 'IN_PROGRESS' } });
        return (0, envelope_1.ok)(attempt);
    }
    async saveAnswer(req, attemptId, dto) {
        const userId = req.user.userId;
        const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, userId } });
        if (!attempt)
            return (0, envelope_1.ok)({ error: 'Attempt not found' });
        const ans = await this.prisma.quizAttemptAnswer.upsert({
            where: { attemptId_questionId: { attemptId, questionId: dto.questionId } },
            create: { attemptId, questionId: dto.questionId, answer: dto.answer },
            update: { answer: dto.answer },
        });
        return (0, envelope_1.ok)(ans);
    }
    async submit(req, attemptId) {
        const userId = req.user.userId;
        const attempt = await this.prisma.quizAttempt.findFirst({ where: { id: attemptId, userId }, include: { quiz: { include: { questions: true } }, answers: true } });
        if (!attempt)
            return (0, envelope_1.ok)({ error: 'Attempt not found' });
        let correct = 0;
        const total = attempt.quiz.questions.length || 1;
        const map = new Map(attempt.answers.map(a => [a.questionId, a.answer]));
        for (const q of attempt.quiz.questions) {
            const a = map.get(q.id);
            if (q.correctAnswer && a != null && String(a).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase())
                correct += 1;
        }
        const scorePercent = Math.round((correct / total) * 100);
        const updated = await this.prisma.quizAttempt.update({ where: { id: attemptId }, data: { status: 'SUBMITTED', submittedAt: new Date(), scorePercent } });
        return (0, envelope_1.ok)({ ...updated, scorePercent });
    }
    async createQuiz(dto) {
        const quiz = await this.prisma.quiz.create({
            data: {
                moduleId: dto.moduleId,
                title: dto.title,
                timeLimitMinutes: dto.timeLimitMinutes ?? 10,
                attemptsAllowed: dto.attemptsAllowed ?? 1,
                passMarkPercent: dto.passMarkPercent ?? 60,
                questions: dto.questions ? { create: dto.questions.map(q => ({ text: q.text, type: (q.type ?? 'MCQ'), options: q.options ?? [], correctAnswer: q.correctAnswer, order: q.order })) } : undefined,
            },
            include: { questions: true },
        });
        return (0, envelope_1.ok)(quiz);
    }
};
exports.QuizzesController = QuizzesController;
__decorate([
    (0, common_1.Get)('quizzes/:quizId'),
    __param(0, (0, common_1.Param)('quizId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "getQuiz", null);
__decorate([
    (0, common_1.Post)('quizzes/:quizId/attempts'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('quizId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "startAttempt", null);
__decorate([
    (0, common_1.Patch)('quizzes/attempts/:attemptId/answers'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('attemptId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, SubmitAnswerDto]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "saveAnswer", null);
__decorate([
    (0, common_1.Post)('quizzes/attempts/:attemptId/submit'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('attemptId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "submit", null);
__decorate([
    (0, roles_decorator_1.Roles)(roles_1.UserRole.STAFF, roles_1.UserRole.ADMIN),
    (0, common_1.Post)('admin/quizzes'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateQuizDto]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "createQuiz", null);
exports.QuizzesController = QuizzesController = __decorate([
    (0, swagger_1.ApiTags)('Quizzes'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], QuizzesController);
//# sourceMappingURL=quizzes.controller.js.map