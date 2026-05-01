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
exports.StaffController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const prisma_service_1 = require("../prisma/prisma.service");
const envelope_1 = require("../../common/envelope");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const roles_1 = require("../../common/roles");
let StaffController = class StaffController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async dashboard(req) {
        const userId = req.user.userId;
        const staff = await this.prisma.staffProfile.findUnique({ where: { userId } });
        const courses = staff ? await this.prisma.course.findMany({ where: { instructorId: staff.id }, orderBy: { createdAt: 'desc' } }) : [];
        const pendingSubmissions = await this.prisma.assignmentSubmission.count({ where: { score: null } });
        return (0, envelope_1.ok)({ staff, courses, pendingSubmissions });
    }
    async submissions(assignmentId) {
        const where = {};
        if (assignmentId)
            where.assignmentId = assignmentId;
        const items = await this.prisma.assignmentSubmission.findMany({ where, include: { assignment: true, user: { select: { id: true, fullName: true, matricNumber: true } }, files: true }, orderBy: { submittedAt: 'desc' } });
        return (0, envelope_1.ok)(items);
    }
};
exports.StaffController = StaffController;
__decorate([
    (0, common_1.Get)('dashboard'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "dashboard", null);
__decorate([
    (0, common_1.Get)('assignments/submissions'),
    __param(0, (0, common_1.Query)('assignmentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "submissions", null);
exports.StaffController = StaffController = __decorate([
    (0, swagger_1.ApiTags)('Staff'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.STAFF, roles_1.UserRole.ADMIN),
    (0, common_1.Controller)('staff'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], StaffController);
//# sourceMappingURL=staff.controller.js.map