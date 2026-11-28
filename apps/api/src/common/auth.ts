import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Role } from '@mezbon/shared';
import { forbidden, unauthorized } from './errors.js';
import { PrismaService } from './prisma.service.js';
import { ACCESS_COOKIE, TokensService } from './tokens.service.js';

export interface AuthUser {
  id: string;
  role: Role;
}

type AuthedRequest = Request & { user?: AuthUser | null };

const IS_PUBLIC = 'mezbon:public';
const ROLES = 'mezbon:roles';

/** The route needs no session. `@CurrentUser()` is still filled in when there is one. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** The route is only for these roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | null =>
    ctx.switchToHttp().getRequest<AuthedRequest>().user ?? null,
);

function bearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : undefined;
}

/**
 * Global guard: every route needs a session unless marked `@Public()`.
 * The role is read from the database on each request, so becoming a host
 * or losing access takes effect immediately.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokensService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (ctx.getType() !== 'http') return true;

    const targets = [ctx.getHandler(), ctx.getClass()];
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token: string | undefined = req.cookies?.[ACCESS_COOKIE] ?? bearer(req);
    const userId = token ? await this.tokens.verify(token, 'access') : null;
    req.user = userId
      ? await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } })
      : null;

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;
    if (!req.user) throw unauthorized();

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    if (roles?.length && !roles.includes(req.user.role)) throw forbidden();
    return true;
  }
}
