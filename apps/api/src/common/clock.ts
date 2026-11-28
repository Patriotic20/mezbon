import { Injectable } from '@nestjs/common';

/** The only source of "now" in the app, so tests can move time. */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
