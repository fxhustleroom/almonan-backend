import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.use(cookieParser());
  // Capture raw body for webhook signature verification
  (app as any).use(require('express').json({ verify: (req:any,_res:any,buf:Buffer)=>{ req.rawBody = buf; } }));
  (app as any).use(require('express').urlencoded({ extended: true, verify: (req:any,_res:any,buf:Buffer)=>{ req.rawBody = buf; } }));
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: true, credentials: true });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Almonan Institute API')
    .setDescription('School Portal API (NestJS + Prisma)')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT ? Number(process.env.PORT) : 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API running on http://localhost:${port}/api/v1`);
  // eslint-disable-next-line no-console
  console.log(`Swagger on http://localhost:${port}/docs`);
}
bootstrap();
