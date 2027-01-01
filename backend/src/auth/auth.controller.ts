import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import type { Request } from 'express';
import { AuditService } from '../admin-ops/audit.service';
import { AdminAuthGuard, type AuthenticatedRequest } from './admin-auth.guard';
import { AuthService } from './auth.service';

class AdminLoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(4)
  password: string;
}

class ChangePasswordDto {
  @IsString()
  @MinLength(4)
  currentPassword: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}

@Controller('api/admin')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly auditService: AuditService
  ) {}

  @Post('login')
  async login(@Req() req: Request, @Body() dto: AdminLoginDto) {
    const result = await this.authService.login(dto.email, dto.password);
    await this.auditService.log({
      adminEmail: result.admin.email,
      action: 'LOGIN',
      ip: req.ip,
    });
    return result;
  }

  @UseGuards(AdminAuthGuard)
  @Get('me')
  me(@Req() req: AuthenticatedRequest) {
    return { admin: req.admin };
  }

  @UseGuards(AdminAuthGuard)
  @Post('change-password')
  async changePassword(@Req() req: AuthenticatedRequest, @Body() dto: ChangePasswordDto) {
    const res = await this.authService.changePassword(req.admin!.sub, dto.currentPassword, dto.newPassword);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'CHANGE_PASSWORD',
      ip: req.ip,
    });
    return res;
  }
}
