import { Module } from '@nestjs/common';
import { BookstoreController } from './bookstore.controller';
@Module({ controllers: [BookstoreController] })
export class BookstoreModule {}
