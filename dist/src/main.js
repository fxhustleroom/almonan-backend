"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const cookieParser = require("cookie-parser");
const helmet_1 = require("helmet");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.use((0, helmet_1.default)());
    app.use(cookieParser());
    app.use(require('express').json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));
    app.use(require('express').urlencoded({ extended: true, verify: (req, _res, buf) => { req.rawBody = buf; } }));
    app.setGlobalPrefix('api/v1');
    app.enableCors({ origin: true, credentials: true });
    app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    const config = new swagger_1.DocumentBuilder()
        .setTitle('Almonan Institute API')
        .setDescription('School Portal API (NestJS + Prisma)')
        .setVersion('1.0.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('docs', app, document);
    const port = process.env.PORT ? Number(process.env.PORT) : 4000;
    await app.listen(port);
    console.log(`API running on http://localhost:${port}/api/v1`);
    console.log(`Swagger on http://localhost:${port}/docs`);
}
bootstrap();
//# sourceMappingURL=main.js.map