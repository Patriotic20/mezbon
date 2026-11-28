import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  BOOKING_STATUSES,
  COMPLAINT_STATUSES,
  complaintDecisionSchema,
  hostDecisionSchema,
  PAYOUT_STATUSES,
  VERIFICATION_STATUSES,
  type BookingStatus,
  type ComplaintStatus,
  type PayoutStatus,
  type VerificationStatus,
} from '@mezbon/shared';
import { z } from 'zod';
import { Roles } from '../common/auth.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { AdminService } from './admin.service.js';

const hostsQuery = z.object({ status: z.enum(VERIFICATION_STATUSES).default('PENDING') });
const bookingsQuery = z.object({ status: z.enum(BOOKING_STATUSES).optional() });
const complaintsQuery = z.object({ status: z.enum(COMPLAINT_STATUSES).default('OPEN') });
const payoutsQuery = z.object({ status: z.enum(PAYOUT_STATUSES).optional() });

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly bookings: BookingsService,
  ) {}

  @Get('hosts')
  hosts(@Query({ schema: hostsQuery }) query: { status: VerificationStatus }) {
    return this.admin.listHosts(query.status);
  }

  @Post('hosts/:id/decision')
  @HttpCode(200)
  async decideHost(
    @Param('id') id: string,
    @Body({ schema: hostDecisionSchema }) body: { approve: boolean; reason?: string | null },
  ) {
    await this.admin.decideHost(id, body.approve, body.reason ?? null);
    return { ok: true };
  }

  @Get('bookings')
  listBookings(@Query({ schema: bookingsQuery }) query: { status?: BookingStatus }) {
    return this.admin.listBookings(query.status);
  }

  @Get('complaints')
  complaints(@Query({ schema: complaintsQuery }) query: { status: ComplaintStatus }) {
    return this.admin.listComplaints(query.status);
  }

  @Post('complaints/:id/decision')
  @HttpCode(200)
  async decideComplaint(
    @Param('id') id: string,
    @Body({ schema: complaintDecisionSchema }) body: { inFavourOf: 'GUEST' | 'HOST'; resolution: string },
  ) {
    await this.bookings.resolveComplaint(id, body.inFavourOf, body.resolution);
    return { ok: true };
  }

  @Get('payouts')
  payouts(@Query({ schema: payoutsQuery }) query: { status?: PayoutStatus }) {
    return this.admin.listPayouts(query.status);
  }
}
