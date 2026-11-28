import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  loginSchema,
  phoneSchema,
  phoneVerifySchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from '@mezbon/shared';
import { CurrentUser, Public, type AuthUser } from '../common/auth.js';
import { unauthorized } from '../common/errors.js';
import { REFRESH_COOKIE, TokensService } from '../common/tokens.service.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterInput, @Res({ passthrough: true }) res: Response) {
    const userId = await this.auth.register(body);
    await this.tokens.setCookies(res, userId);
    return this.users.me(userId);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginInput, @Res({ passthrough: true }) res: Response) {
    const userId = await this.auth.login(body);
    await this.tokens.setCookies(res, userId);
    return this.users.me(userId);
  }

  /**
   * Who is signed in, or `{ user: null }` for a visitor. Unlike `GET /me` this
   * is not an error for anonymous visitors, and it quietly renews an expired
   * session from the refresh cookie, so a page load needs one request.
   */
  @Public()
  @Get('session')
  async session(@CurrentUser() user: AuthUser | null, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (user) return { user: await this.users.me(user.id) };

    const token: string | undefined = req.cookies?.[REFRESH_COOKIE];
    const userId = token ? await this.tokens.verify(token, 'refresh') : null;
    if (!userId || !(await this.users.exists(userId))) return { user: null };
    await this.tokens.setCookies(res, userId);
    return { user: await this.users.me(userId) };
  }

  /** A short-lived token for opening the WebSocket; see TokensService. */
  @Get('socket-token')
  async socketToken(@CurrentUser() user: AuthUser) {
    return { token: await this.tokens.sign(user.id, 'socket') };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: string | undefined = req.cookies?.[REFRESH_COOKIE];
    const userId = token ? await this.tokens.verify(token, 'refresh') : null;
    if (!userId || !(await this.users.exists(userId))) {
      this.tokens.clearCookies(res);
      throw unauthorized();
    }
    await this.tokens.setCookies(res, userId);
    return { ok: true };
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    this.tokens.clearCookies(res);
    return { ok: true };
  }

  @Post('phone/send-code')
  @HttpCode(200)
  async sendCode(@CurrentUser() user: AuthUser, @Body({ schema: phoneSchema }) body: { phone: string }) {
    await this.auth.sendPhoneCode(user.id, body.phone);
    return { ok: true };
  }

  @Post('phone/verify')
  @HttpCode(200)
  async verify(
    @CurrentUser() user: AuthUser,
    @Body({ schema: phoneVerifySchema }) body: { phone: string; code: string },
  ) {
    await this.auth.verifyPhone(user.id, body.phone, body.code);
    return this.users.me(user.id);
  }
}
