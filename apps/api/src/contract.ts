/**
 * Compile-time check that what the API returns matches the wire types the
 * web app is built against (@mezbon/shared). Nothing here runs: if a view and
 * its DTO drift apart, `tsc` fails on the line that names them.
 */
import type {
  AdminBookingDto,
  AdminComplaintDto,
  AdminHostDto,
  AdminPayoutDto,
  ApplicationDto,
  BookingDto,
  HostReviewDto,
  HostSearchDto,
  MeDto,
  MessageDto,
  NotificationListDto,
  OpenRequestDto,
  PublicHostDto,
  QuoteDto,
} from '@mezbon/shared';
import type { AdminService } from './admin/admin.service.js';
import type { BookingsService } from './bookings/bookings.service.js';
import type { ChatService } from './bookings/chat.service.js';
import type { OpenRequestsService } from './bookings/open-requests.service.js';
import type { HostsService } from './hosts/hosts.service.js';
import type { NotificationsService } from './notifications/notifications.service.js';
import type { ReviewsService } from './reviews/reviews.service.js';
import type { UsersService } from './users/users.service.js';

/** A value after JSON.stringify -> JSON.parse: dates become strings. */
type Wire<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Wire<U>[]
    : T extends object
      ? { [K in keyof T]: Wire<T[K]> }
      : T;

type Returns<F extends (...args: never[]) => unknown> = Wire<Awaited<ReturnType<F>>>;
type Matches<Actual extends Expected, Expected> = Actual;

export type Contract = [
  Matches<Returns<UsersService['me']>, MeDto>,
  Matches<Returns<HostsService['getPublic']>, PublicHostDto>,
  Matches<Returns<HostsService['search']>, HostSearchDto>,
  Matches<Returns<BookingsService['quote']>, QuoteDto>,
  Matches<Returns<BookingsService['get']>, BookingDto>,
  Matches<Returns<ChatService['send']>, MessageDto>,
  Matches<Returns<OpenRequestsService['feed']>, OpenRequestDto[]>,
  Matches<Returns<OpenRequestsService['applications']>, ApplicationDto[]>,
  Matches<Returns<ReviewsService['listForHost']>, HostReviewDto[]>,
  Matches<Returns<NotificationsService['list']>, Omit<NotificationListDto, 'items'> & { items: unknown[] }>,
  Matches<Returns<AdminService['listHosts']>, AdminHostDto[]>,
  Matches<Returns<AdminService['listBookings']>, AdminBookingDto[]>,
  Matches<Returns<AdminService['listComplaints']>, AdminComplaintDto[]>,
  Matches<Returns<AdminService['listPayouts']>, AdminPayoutDto[]>,
];
