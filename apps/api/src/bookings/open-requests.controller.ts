import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { applySchema, approveSchema, createOpenRequestSchema, type CreateOpenRequestInput } from '@mezbon/shared';
import { CurrentUser, Roles, type AuthUser } from '../common/auth.js';
import { OpenRequestsService } from './open-requests.service.js';

@Controller()
export class OpenRequestsController {
  constructor(private readonly open: OpenRequestsService) {}

  /** A guest posts a request without choosing a host; the hosts of the city apply. */
  @Post('open-requests')
  create(@CurrentUser() user: AuthUser, @Body({ schema: createOpenRequestSchema }) body: CreateOpenRequestInput) {
    return this.open.create(user.id, body);
  }

  /** A host's feed: open requests in their city. */
  @Roles('HOST')
  @Get('open-requests')
  feed(@CurrentUser() user: AuthUser) {
    return this.open.feed(user.id);
  }

  @Roles('HOST')
  @Post('open-requests/:id/applications')
  @HttpCode(200)
  async apply(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: applySchema }) body: { message?: string | null },
  ) {
    await this.open.apply(user.id, id, body.message ?? null);
    return { ok: true };
  }

  @Roles('HOST')
  @Delete('open-requests/:id/applications/mine')
  async withdraw(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.open.withdraw(user.id, id);
    return { ok: true };
  }

  @Get('bookings/:id/applications')
  applications(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.open.applications(user.id, id);
  }

  @Post('bookings/:id/applications/:applicationId/approve')
  @HttpCode(200)
  approve(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('applicationId') applicationId: string,
    @Body({ schema: approveSchema }) body: { paymentToken: string },
  ) {
    return this.open.approve(user.id, id, applicationId, body.paymentToken);
  }
}
