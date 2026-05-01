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
exports.UploadsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const envelope_1 = require("../../common/envelope");
const class_validator_1 = require("class-validator");
class PresignDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PresignDto.prototype, "purpose", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PresignDto.prototype, "filename", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PresignDto.prototype, "mimeType", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PresignDto.prototype, "sizeBytes", void 0);
class PresignBatchDto {
}
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], PresignBatchDto.prototype, "items", void 0);
let UploadsController = class UploadsController {
    async presign(dto) {
        const key = `${dto.purpose}/${Date.now()}_${dto.filename}`;
        return (0, envelope_1.ok)({ key, uploadUrl: `https://upload.example.com/${key}`, publicUrl: `https://cdn.example.com/${key}` });
    }
    async presignBatch(dto) {
        const res = dto.items.map(i => {
            const key = `${i.purpose}/${Date.now()}_${i.filename}`;
            return { key, uploadUrl: `https://upload.example.com/${key}`, publicUrl: `https://cdn.example.com/${key}` };
        });
        return (0, envelope_1.ok)(res);
    }
};
exports.UploadsController = UploadsController;
__decorate([
    (0, common_1.Post)('presign'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PresignDto]),
    __metadata("design:returntype", Promise)
], UploadsController.prototype, "presign", null);
__decorate([
    (0, common_1.Post)('presign/batch'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PresignBatchDto]),
    __metadata("design:returntype", Promise)
], UploadsController.prototype, "presignBatch", null);
exports.UploadsController = UploadsController = __decorate([
    (0, swagger_1.ApiTags)('Uploads'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('uploads')
], UploadsController);
//# sourceMappingURL=uploads.controller.js.map