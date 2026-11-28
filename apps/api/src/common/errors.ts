import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Every error the API returns has a stable machine-readable `code`;
 * the web app translates codes, it never shows `message` to users.
 */
export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    public readonly code: string,
    details?: unknown,
  ) {
    super({ statusCode: status, code, message: code, ...(details === undefined ? {} : { details }) }, status);
  }
}

export const badRequest = (code: string, details?: unknown) => new ApiError(HttpStatus.BAD_REQUEST, code, details);
export const unauthorized = (code = 'UNAUTHENTICATED') => new ApiError(HttpStatus.UNAUTHORIZED, code);
export const paymentRequired = (code = 'PAYMENT_DECLINED') => new ApiError(HttpStatus.PAYMENT_REQUIRED, code);
export const forbidden = (code = 'FORBIDDEN') => new ApiError(HttpStatus.FORBIDDEN, code);
export const notFound = (code = 'NOT_FOUND') => new ApiError(HttpStatus.NOT_FOUND, code);
export const conflict = (code: string, details?: unknown) => new ApiError(HttpStatus.CONFLICT, code, details);
export const tooManyRequests = (code: string) => new ApiError(HttpStatus.TOO_MANY_REQUESTS, code);
