import { Module } from '@nestjs/common';
import { SupportController, AdminSupportController } from './support.controller';
@Module({ controllers: [SupportController, AdminSupportController] })
export class SupportModule {}
