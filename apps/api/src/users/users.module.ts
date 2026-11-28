import { Module } from '@nestjs/common';
import { StorageService } from './storage.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, StorageService],
  exports: [UsersService, StorageService],
})
export class UsersModule {}
