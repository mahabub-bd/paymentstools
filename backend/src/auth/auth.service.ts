import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUserEntity } from '../entities/admin-user.entity';
import { hashPassword, signAdminToken, verifyPassword } from './password.util';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

interface LoginAttemptRecord {
  count: number;
  resetAt: number;
}

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private readonly failedLogins = new Map<string, LoginAttemptRecord>();

  constructor(
    @InjectRepository(AdminUserEntity)
    private readonly adminRepo: Repository<AdminUserEntity>,
    private readonly config: ConfigService
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.adminRepo.count();
    if (count === 0) {
      const email = (this.config.get<string>('ADMIN_EMAIL') || 'contact@mahabub.bd').trim().toLowerCase();
      const password = this.config.get<string>('ADMIN_PASSWORD') || 'admin1234';
      const user = this.adminRepo.create({
        email,
        name: 'Mahabub Hossain',
        passwordHash: hashPassword(password),
        active: true,
      });
      await this.adminRepo.save(user);
      this.logger.log(`Seeded initial admin user: ${email}`);
    }
  }

  private attemptKey(ip: string, email: string): string {
    return `${ip || 'unknown'}::${email.trim().toLowerCase()}`;
  }

  private assertNotLocked(ip: string, email: string): void {
    const key = this.attemptKey(ip, email);
    const entry = this.failedLogins.get(key);
    if (!entry) return;
    const now = Date.now();
    if (now >= entry.resetAt) {
      this.failedLogins.delete(key);
      return;
    }
    if (entry.count >= MAX_FAILED_ATTEMPTS) {
      const minsLeft = Math.max(1, Math.ceil((entry.resetAt - now) / 60_000));
      throw new HttpException(
        `Too many failed login attempts. Try again in ${minsLeft} minute(s).`,
        HttpStatus.TOO_MANY_REQUESTS
      );
    }
  }

  private recordFailedAttempt(ip: string, email: string): number {
    const key = this.attemptKey(ip, email);
    const now = Date.now();
    const existing = this.failedLogins.get(key);
    if (!existing || now >= existing.resetAt) {
      this.failedLogins.set(key, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
      return MAX_FAILED_ATTEMPTS - 1;
    }
    existing.count += 1;
    return Math.max(0, MAX_FAILED_ATTEMPTS - existing.count);
  }

  async login(emailRaw: string, password: string, ip = 'unknown') {
    const email = emailRaw.trim().toLowerCase();
    this.assertNotLocked(ip, email);

    const admin = await this.adminRepo.findOne({ where: { email } });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      const remaining = this.recordFailedAttempt(ip, email);
      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid email or password (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`
          : 'Too many failed login attempts. Account login temporarily locked for 15 minutes.'
      );
    }

    if (!admin.active) {
      throw new UnauthorizedException('This admin account has been disabled');
    }

    this.failedLogins.delete(this.attemptKey(ip, email));
    admin.lastLoginAt = new Date();
    await this.adminRepo.save(admin);

    const secret = this.config.get<string>('JWT_SECRET') || 'dev-paymentstools-jwt-secret-change-in-prod';
    const expiresHours = Number(this.config.get<string>('JWT_EXPIRES_HOURS') || '24');
    const token = signAdminToken({ sub: admin.id, email: admin.email, name: admin.name }, secret, expiresHours);
    return {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        lastLoginAt: admin.lastLoginAt,
      },
    };
  }

  async isAdminActive(adminId: string): Promise<boolean> {
    const account = await this.adminRepo.findOne({
      where: { id: adminId },
      select: { id: true, active: true },
    });
    return Boolean(account && account.active);
  }

  async changePassword(adminId: string, currentPassword: string, newPassword: string) {
    const admin = await this.adminRepo.findOne({ where: { id: adminId } });
    if (!admin || !verifyPassword(currentPassword, admin.passwordHash)) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    admin.passwordHash = hashPassword(newPassword);
    await this.adminRepo.save(admin);
    return { updated: true };
  }

  async listAdmins() {
    const users = await this.adminRepo.find({ order: { createdAt: 'ASC' } });
    return {
      items: users.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        active: u.active,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
      total: users.length,
    };
  }

  async createAdmin(params: { email: string; name: string; password: string }) {
    const email = params.email.trim().toLowerCase();
    const existing = await this.adminRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('An admin user with this email already exists');
    }
    const created = this.adminRepo.create({
      email,
      name: params.name.trim(),
      passwordHash: hashPassword(params.password),
      active: true,
    });
    const saved = await this.adminRepo.save(created);
    return {
      id: saved.id,
      email: saved.email,
      name: saved.name,
      active: saved.active,
      lastLoginAt: saved.lastLoginAt,
      createdAt: saved.createdAt,
    };
  }

  async updateAdmin(id: string, currentAdminId: string, patch: { name?: string; active?: boolean }) {
    const user = await this.adminRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Admin user not found');

    if (patch.active === false && id === currentAdminId) {
      throw new BadRequestException('You cannot disable your own active admin account');
    }
    if (patch.active === false) {
      const activeCount = await this.adminRepo.count({ where: { active: true } });
      if (activeCount <= 1 && user.active) {
        throw new BadRequestException('Cannot disable the last active admin account');
      }
    }

    if (patch.name !== undefined && patch.name.trim()) user.name = patch.name.trim();
    if (patch.active !== undefined) user.active = patch.active;
    const saved = await this.adminRepo.save(user);
    return {
      id: saved.id,
      email: saved.email,
      name: saved.name,
      active: saved.active,
      lastLoginAt: saved.lastLoginAt,
      createdAt: saved.createdAt,
    };
  }

  async removeAdmin(id: string, currentAdminId: string) {
    if (id === currentAdminId) {
      throw new BadRequestException('You cannot delete your own admin account');
    }
    const user = await this.adminRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Admin user not found');

    const totalAdmins = await this.adminRepo.count();
    if (totalAdmins <= 1) {
      throw new BadRequestException('Cannot delete the last admin account');
    }

    await this.adminRepo.delete({ id });
    return { deleted: true, email: user.email };
  }
}
