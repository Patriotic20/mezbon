import { Body, Controller, Get, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { updateMeSchema, type UpdateMeInput } from '@mezbon/shared';
import { CurrentUser, type AuthUser } from '../common/auth.js';
import { badRequest } from '../common/errors.js';
import { MAX_PHOTO_BYTES, StorageService } from './storage.service.js';
import { UsersService } from './users.service.js';

@Controller('me')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }

  @Patch()
  update(@CurrentUser() user: AuthUser, @Body({ schema: updateMeSchema }) body: UpdateMeInput) {
    return this.users.update(user.id, body);
  }

  @Post('photo')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES, files: 1 } }))
  async photo(@CurrentUser() user: AuthUser, @UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) throw badRequest('PHOTO_REQUIRED');
    return this.users.setPhoto(user.id, await this.storage.saveImage(file.buffer));
  }
}
