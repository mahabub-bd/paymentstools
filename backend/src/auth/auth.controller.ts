import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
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

class CreateAdminUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsString()
  @MinLength(6)
  @MaxLength(120)
  password: string;
}

class UpdateAdminUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

@Controller('api/admin')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly auditService: AuditService
  ) {}

  @Post('login')
  async login(@Req() req: Request, @Body() dto: AdminLoginDto) {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.ip) || 'unknown';
    const result = await this.authService.login(dto.email, dto.password, ip);
    await this.auditService.log({
      adminEmail: result.admin.email,
      action: 'LOGIN',
      ip,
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

  @UseGuards(AdminAuthGuard)
  @Get('users')
  listAdmins() {
    return this.authService.listAdmins();
  }

  @UseGuards(AdminAuthGuard)
  @Post('users')
  async createAdmin(@Req() req: AuthenticatedRequest, @Body() dto: CreateAdminUserDto) {
    const created = await this.authService.createAdmin(dto);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'CREATE_ADMIN',
      target: created.email,
      details: `name=${created.name}`,
      ip: req.ip,
    });
    return created;
  }

  @UseGuards(AdminAuthGuard)
  @Patch('users/:id')
  async updateAdmin(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserDto
  ) {
    const updated = await this.authService.updateAdmin(id, req.admin!.sub, dto);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'UPDATE_ADMIN',
      target: updated.email,
      details: `active=${updated.active}`,
      ip: req.ip,
    });
    return updated;
  }

  @UseGuards(AdminAuthGuard)
  @Delete('users/:id')
  async removeAdmin(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const res = await this.authService.removeAdmin(id, req.admin!.sub);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'DELETE_ADMIN',
      target: res.email,
      ip: req.ip,
    });
    return res;
  }
}
