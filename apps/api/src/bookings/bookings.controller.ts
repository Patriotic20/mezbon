import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  cancelSchema,
  complaintSchema,
  createBookingSchema,
  messageSchema,
  quoteSchema,
  type CreateBookingInput,
  type QuoteInput,
} from '@mezbon/shared';
import { z } from 'zod';
import { CurrentUser, Public, type AuthUser } from '../common/auth.js';
import { BookingsService } from './bookings.service.js';
import { ChatService } from './chat.service.js';

const listSchema = z.object({ side: z.enum(['guest', 'host']).default('guest') });

@Controller()
export class BookingsController {
  constructor(
    private readonly bookings: BookingsService,
    private readonly chat: ChatService,
  ) {}

  @Public()
  @Post('pricing/quote')
  @HttpCode(200)
  quote(@CurrentUser() user: AuthUser | null, @Body({ schema: quoteSchema }) body: QuoteInput) {
    return this.bookings.quote(body, user?.id);
  }

  @Post('bookings')
  create(@CurrentUser() user: AuthUser, @Body({ schema: createBookingSchema }) body: CreateBookingInput) {
    return this.bookings.create(user.id, body);
  }

  @Get('bookings')
  list(@CurrentUser() user: AuthUser, @Query({ schema: listSchema }) query: { side: 'guest' | 'host' }) {
    return this.bookings.list(user.id, query.side);
  }

  @Get('bookings/:id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.get(user.id, id);
  }

  @Get('bookings/:id/similar-hosts')
  similar(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.similarHosts(user.id, id);
  }

  @Post('bookings/:id/accept')
  @HttpCode(200)
  accept(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.accept(user.id, id);
  }

  @Post('bookings/:id/decline')
  @HttpCode(200)
  decline(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.decline(user.id, id);
  }

  @Post('bookings/:id/cancel')
  @HttpCode(200)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: cancelSchema }) body: { reason?: string | null },
  ) {
    return this.bookings.cancel(user.id, id, body.reason ?? null);
  }

  @Post('bookings/:id/complete')
  @HttpCode(200)
  complete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.complete(user.id, id);
  }

  @Post('bookings/:id/no-show')
  @HttpCode(200)
  noShow(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.reportNoShow(user.id, id);
  }

  @Post('bookings/:id/complaint')
  @HttpCode(200)
  complain(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: complaintSchema }) body: { text: string },
  ) {
    return this.bookings.complain(user.id, id, body.text);
  }

  @Get('bookings/:id/messages')
  messages(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.chat.list(user.id, id);
  }

  @Post('bookings/:id/messages')
  send(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: messageSchema }) body: { text: string }) {
    return this.chat.send(user.id, id, body.text);
  }
}
