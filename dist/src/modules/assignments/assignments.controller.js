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
exports.AssignmentsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const prisma_service_1 = require("../prisma/prisma.service");
const envelope_1 = require("../../common/envelope");
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_1 = require("../../common/roles");
class CreateAssignmentDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "courseId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "instructions", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateAssignmentDto.prototype, "dueDate", void 0);
class SubmitFileDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitFileDto.prototype, "url", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitFileDto.prototype, "mimeType", void 0);
class SubmitAssignmentDto {
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitAssignmentDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SubmitFileDto),
    __metadata("design:type", Array)
], SubmitAssignmentDto.prototype, "files", void 0);
class GradeDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GradeDto.prototype, "submissionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Number)
], GradeDto.prototype, "score", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GradeDto.prototype, "feedback", void 0);
let AssignmentsController = class AssignmentsController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async mySubmissions(req) {
        const userId = req.user.userId;
        const items = await this.prisma.assignmentSubmission.findMany({ where: { userId }, include: { assignment: true, files: true }, orderBy: { updatedAt: 'desc' } });
        return (0, envelope_1.ok)(items);
    }
    async submit(req, assignmentId, dto) {
        const userId = req.user.userId;
        const submission = await this.prisma.assignmentSubmission.upsert({
            where: { assignmentId_userId: { assignmentId, userId } },
            create: { assignmentId, userId, notes: dto.notes, files: dto.files ? { create: dto.files } : undefined },
            update: { notes: dto.notes, files: dto.files ? { deleteMany: {}, create: dto.files } : undefined, updatedAt: new Date() },
            include: { files: true },
        });
        return (0, envelope_1.ok)(submission);
    }
    async create(dto) {
        const assignment = await this.prisma.assignment.create({ data: { courseId: dto.courseId, title: dto.title, instructions: dto.instructions, dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined } });
        return (0, envelope_1.ok)(assignment);
    }
    async grade(dto) {
        const updated = await this.prisma.assignmentSubmission.update({ where: { id: dto.submissionId }, data: { score: dto.score ?? undefined, feedback: dto.feedback ?? undefined } });
        return (0, envelope_1.ok)(updated);
    }
    async listSubmissions(assignmentId) {
        const items = await this.prisma.assignmentSubmission.findMany({ where: { assignmentId }, include: { user: { select: { id: true, fullName: true, matricNumber: true } }, files: true }, orderBy: { submittedAt: 'desc' } });
        return (0, envelope_1.ok)(items);
    }
};
exports.AssignmentsController = AssignmentsController;
__decorate([
    (0, common_1.Get)('assignments/my'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AssignmentsController.prototype, "mySubmissions", null);
__decorate([
    (0, common_1.Post)('assignments/:assignmentId/submit'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('assignmentId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, SubmitAssignmentDto]),
    __metadata("design:returntype", Promise)
], AssignmentsController.prototype, "submit", null);
__decorate([
    (0, roles_decorator_1.Roles)(roles_1.UserRole.STAFF, roles_1.UserRole.ADMIN),
    (0, common_1.Post)('admin/assignments'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateAssignmentDto]),
    __metadata("design:returntype", Promise)
], AssignmentsController.prototype, "create", null);
__decorate([
    (0, roles_decorator_1.Roles)(roles_1.UserRole.STAFF, roles_1.UserRole.ADMIN),
    (0, common_1.Post)('staff/assignments/grade'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [GradeDto]),
    __metadata("design:returntype", Promise)
], AssignmentsController.prototype, "grade", null);
__decorate([
    (0, roles_decorator_1.Roles)(roles_1.UserRole.STAFF, roles_1.UserRole.ADMIN),
    (0, common_1.Get)('staff/assignments/:assignmentId/submissions'),
    __param(0, (0, common_1.Param)('assignmentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AssignmentsController.prototype, "listSubmissions", null);
exports.AssignmentsController = AssignmentsController = __decorate([
    (0, swagger_1.ApiTags)('Assignments'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AssignmentsController);
//# sourceMappingURL=assignments.controller.js.map