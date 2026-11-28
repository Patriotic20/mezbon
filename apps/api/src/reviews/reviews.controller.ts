import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { reviewSchema, type ReviewInput } from '@mezbon/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth.js';
import { ReviewsService } from './reviews.service.js';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post('bookings/:id/review')
  create(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: reviewSchema }) body: ReviewInput) {
    return this.reviews.create(user.id, id, body);
  }

  @Public()
  @Get('hosts/:id/reviews')
  forHost(@Param('id') id: string) {
    return this.reviews.listForHost(id);
  }
}
