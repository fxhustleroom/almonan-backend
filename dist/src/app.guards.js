"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppGuards = void 0;
const core_1 = require("@nestjs/core");
const jwt_auth_guard_1 = require("./common/guards/jwt-auth.guard");
const roles_guard_1 = require("./common/guards/roles.guard");
exports.AppGuards = [{ provide: core_1.APP_GUARD, useClass: jwt_auth_guard_1.JwtAuthGuard }, { provide: core_1.APP_GUARD, useClass: roles_guard_1.RolesGuard }];
//# sourceMappingURL=app.guards.js.map