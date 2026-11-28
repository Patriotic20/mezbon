import { Injectable, Logger } from '@nestjs/common';

/** Sends text messages. Swap the implementation for a real gateway (e.g. Eskiz) in production. */
export abstract class SmsProvider {
  abstract send(phone: string, text: string): Promise<void>;
}

/** Development stand-in: the message goes to the server log instead of a phone. */
@Injectable()
export class LogSmsProvider extends SmsProvider {
  private readonly logger = new Logger('SMS');
  /** Last message per phone number, for tests. */
  readonly sent = new Map<string, string>();

  async send(phone: string, text: string): Promise<void> {
    this.sent.set(phone, text);
    this.logger.log(`to ${phone}: ${text}`);
  }
}
