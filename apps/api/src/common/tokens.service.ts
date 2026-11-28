import { Injectable } from '@nestjs/common';
import type { CookieOptions, Response } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import { AppConfig } from '../config.js';

export const ACCESS_COOKIE = 'mz_access';
export const REFRESH_COOKIE = 'mz_refresh';

const ACCESS_TTL_S = 15 * 60;
const REFRESH_TTL_S = 30 * 24 * 60 * 60;
const SOCKET_TTL_S = 5 * 60;

/**
 * `access` and `refresh` live in httpOnly cookies. `socket` is handed to the page's
 * script so it can open the WebSocket on the API's own domain, where the cookies
 * are not sent; it is short-lived and accepted nowhere else.
 */
type TokenType = 'access' | 'refresh' | 'socket';

const TTL_S: Record<TokenType, number> = { access: ACCESS_TTL_S, refresh: REFRESH_TTL_S, socket: SOCKET_TTL_S };

@Injectable()
export class TokensService {
  private readonly key: Uint8Array;

  constructor(private readonly config: AppConfig) {
    this.key = new TextEncoder().encode(config.jwtSecret);
  }

  sign(userId: string, type: TokenType): Promise<string> {
    return new SignJWT({ typ: type })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(`${TTL_S[type]}s`)
      .sign(this.key);
  }

  /** The user id the token was issued to, or null if it is invalid, expired or of the other type. */
  async verify(token: string, type: TokenType): Promise<string | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: ['HS256'] });
      return payload['typ'] === type && typeof payload.sub === 'string' ? payload.sub : null;
    } catch {
      return null;
    }
  }

  async setCookies(res: Response, userId: string): Promise<void> {
    res.cookie(ACCESS_COOKIE, await this.sign(userId, 'access'), this.cookie(ACCESS_TTL_S));
    res.cookie(REFRESH_COOKIE, await this.sign(userId, 'refresh'), this.cookie(REFRESH_TTL_S));
  }

  clearCookies(res: Response): void {
    res.clearCookie(ACCESS_COOKIE, this.cookie());
    res.clearCookie(REFRESH_COOKIE, this.cookie());
  }

  private cookie(maxAgeS?: number): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.isProduction,
      path: '/',
      ...(maxAgeS === undefined ? {} : { maxAge: maxAgeS * 1000 }),
    };
  }
}

/** Minimal Cookie header parser, for the WebSocket handshake where cookie-parser does not run. */
export function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq < 1) continue;
    try {
      cookies[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      // a malformed value is simply not a cookie we can use
    }
  }
  return cookies;
}
