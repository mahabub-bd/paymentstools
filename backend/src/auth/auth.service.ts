import { Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUserEntity } from '../entities/admin-user.entity';
import { hashPassword, signAdminToken, verifyPassword } from './password.util';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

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
      });
      await this.adminRepo.save(user);
      this.logger.log(`Seeded initial admin user: ${email}`);
    }
  }

  async login(emailRaw: string, password: string) {
    const email = emailRaw.trim().toLowerCase();
    const admin = await this.adminRepo.findOne({ where: { email } });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const secret = this.config.get<string>('JWT_SECRET') || 'dev-paymentstools-jwt-secret-change-in-prod';
    const expiresHours = Number(this.config.get<string>('JWT_EXPIRES_HOURS') || '24');
    const token = signAdminToken({ sub: admin.id, email: admin.email, name: admin.name }, secret, expiresHours);
    return {
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    };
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
}
