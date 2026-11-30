import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put, Query } from '@nestjs/common';
import {
  activeNowSchema,
  hostProfileSchema,
  hostSearchSchema,
  payoutCardSchema,
  type HostProfileInput,
  type HostSearchInput,
} from '@mezbon/shared';
import { CurrentUser, Public, Roles, type AuthUser } from '../common/auth.js';
import { UsersService } from '../users/users.service.js';
import { HostsService } from './hosts.service.js';

@Controller()
export class HostsController {
  constructor(
    private readonly hosts: HostsService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Get('hosts')
  search(@CurrentUser() user: AuthUser | null, @Query({ schema: hostSearchSchema }) query: HostSearchInput) {
    return this.hosts.search(query, user?.id);
  }

  @Public()
  @Get('hosts/:id')
  get(@Param('id') id: string) {
    return this.hosts.getPublic(id);
  }

  @Put('me/host-profile')
  async save(@CurrentUser() user: AuthUser, @Body({ schema: hostProfileSchema }) body: HostProfileInput) {
    await this.hosts.saveProfile(user.id, body);
    return this.users.me(user.id);
  }

  @Roles('HOST')
  @Post('me/host-profile/card')
  @HttpCode(200)
  async card(@CurrentUser() user: AuthUser, @Body({ schema: payoutCardSchema }) body: { cardNumber: string }) {
    await this.hosts.setPayoutCard(user.id, body.cardNumber);
    return this.users.me(user.id);
  }

  @Roles('HOST')
  @Post('me/host-profile/submit')
  @HttpCode(200)
  async submit(@CurrentUser() user: AuthUser) {
    await this.hosts.submit(user.id);
    return this.users.me(user.id);
  }

  @Roles('HOST')
  @Patch('me/host-profile/active-now')
  activeNow(@CurrentUser() user: AuthUser, @Body({ schema: activeNowSchema }) body: { active: boolean }) {
    return this.hosts.setActiveNow(user.id, body.active);
  }
}
