import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { verifyAdminToken, type AdminJwtPayload } from './password.util';

export interface AuthenticatedRequest extends Request {
  admin?: AdminJwtPayload;
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      throw new UnauthorizedException('Missing admin authorization token');
    }
    const secret = this.config.get<string>('JWT_SECRET') || 'dev-paymentstools-jwt-secret-change-in-prod';
    const payload = verifyAdminToken(match[1].trim(), secret);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired admin token');
    }
    req.admin = payload;
    return true;
  }
}
