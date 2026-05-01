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
exports.CartController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const prisma_service_1 = require("../prisma/prisma.service");
const envelope_1 = require("../../common/envelope");
const class_validator_1 = require("class-validator");
class AddItemDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AddItemDto.prototype, "productId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], AddItemDto.prototype, "quantity", void 0);
let CartController = class CartController {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async get(req) {
        const userId = req.user.userId;
        const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {}, include: { items: { include: { product: true } } } });
        return (0, envelope_1.ok)(cart);
    }
    async add(req, dto) {
        const userId = req.user.userId;
        const cart = await this.prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
        const item = await this.prisma.cartItem.upsert({
            where: { cartId_productId: { cartId: cart.id, productId: dto.productId } },
            create: { cartId: cart.id, productId: dto.productId, quantity: dto.quantity ?? 1 },
            update: { quantity: dto.quantity ?? 1 },
        });
        return (0, envelope_1.ok)(item);
    }
    async remove(req, productId) {
        const userId = req.user.userId;
        const cart = await this.prisma.cart.findUnique({ where: { userId } });
        if (!cart)
            return (0, envelope_1.ok)({ removed: true });
        await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
        return (0, envelope_1.ok)({ removed: true });
    }
    async clear(req) {
        const userId = req.user.userId;
        const cart = await this.prisma.cart.findUnique({ where: { userId } });
        if (cart)
            await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
        return (0, envelope_1.ok)({ cleared: true });
    }
};
exports.CartController = CartController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "get", null);
__decorate([
    (0, common_1.Post)('items'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, AddItemDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "add", null);
__decorate([
    (0, common_1.Delete)('items/:productId'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('productId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)('clear'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "clear", null);
exports.CartController = CartController = __decorate([
    (0, swagger_1.ApiTags)('Cart'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('cart'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CartController);
//# sourceMappingURL=cart.controller.js.map