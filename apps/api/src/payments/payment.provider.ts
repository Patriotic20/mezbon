import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export class PaymentDeclinedError extends Error {
  constructor(reason = 'DECLINED') {
    super(reason);
    this.name = 'PaymentDeclinedError';
  }
}

export interface HoldInput {
  /** Amount in whole so'm. */
  amountUzs: number;
  /** Card token from the provider's own widget; card numbers never reach our server. */
  cardToken: string;
  /** Our booking id, for reconciliation. */
  reference: string;
}

export interface PayoutInput {
  amountUzs: number;
  cardToken: string;
  reference: string;
}

/**
 * The payment system (Click, Payme, ATMOS, ...) behind one interface.
 *
 * A provider without real holds implements `hold` as a charge and `release`
 * as a full refund; the rest of the app does not need to know the difference.
 */
export abstract class PaymentProvider {
  abstract readonly name: string;
  /** Reserves the amount on the guest's card. Throws PaymentDeclinedError. */
  abstract hold(input: HoldInput): Promise<{ ref: string }>;
  /** Takes the reserved money. */
  abstract capture(ref: string): Promise<void>;
  /** Gives up a reservation that was never captured. */
  abstract release(ref: string): Promise<void>;
  /** Returns part or all of a captured payment. */
  abstract refund(ref: string, amountUzs: number): Promise<void>;
  /** Turns a host's card number into a token for payouts. */
  abstract tokenizeCard(cardNumber: string): Promise<{ token: string; last4: string }>;
  /** Sends money to a host's card. */
  abstract payout(input: PayoutInput): Promise<{ ref: string }>;
}

export interface MockOperation {
  type: 'hold' | 'capture' | 'release' | 'refund' | 'payout';
  ref: string;
  amountUzs?: number;
}

/**
 * Test double used until a real provider is chosen. Nothing leaves the process.
 * A card token starting with `decline` is refused, to exercise the failure path.
 */
@Injectable()
export class MockPaymentProvider extends PaymentProvider {
  readonly name = 'mock';
  readonly operations: MockOperation[] = [];

  async hold({ amountUzs, cardToken }: HoldInput): Promise<{ ref: string }> {
    if (cardToken.startsWith('decline')) throw new PaymentDeclinedError();
    const ref = `mock_hold_${randomUUID()}`;
    this.operations.push({ type: 'hold', ref, amountUzs });
    return { ref };
  }

  async capture(ref: string): Promise<void> {
    this.operations.push({ type: 'capture', ref });
  }

  async release(ref: string): Promise<void> {
    this.operations.push({ type: 'release', ref });
  }

  async refund(ref: string, amountUzs: number): Promise<void> {
    this.operations.push({ type: 'refund', ref, amountUzs });
  }

  async tokenizeCard(cardNumber: string): Promise<{ token: string; last4: string }> {
    return { token: `mock_card_${randomUUID()}`, last4: cardNumber.slice(-4) };
  }

  async payout({ amountUzs }: PayoutInput): Promise<{ ref: string }> {
    const ref = `mock_payout_${randomUUID()}`;
    this.operations.push({ type: 'payout', ref, amountUzs });
    return { ref };
  }
}
