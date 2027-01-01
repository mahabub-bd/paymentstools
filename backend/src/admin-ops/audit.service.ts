import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntity } from '../entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditRepo: Repository<AuditLogEntity>
  ) {}

  async log(entry: {
    adminEmail: string;
    action: string;
    target?: string;
    details?: string;
    ip?: string;
  }): Promise<void> {
    try {
      const row = this.auditRepo.create({
        adminEmail: entry.adminEmail,
        action: entry.action,
        target: entry.target?.slice(0, 180) || null,
        details: entry.details?.slice(0, 1000) || null,
        ip: entry.ip?.slice(0, 64) || null,
      });
      await this.auditRepo.save(row);
    } catch {
      // Never break main request on audit log failure
    }
  }

  async findRecent(limit = 100) {
    const take = Math.max(1, Math.min(300, limit));
    const items = await this.auditRepo.find({
      order: { createdAt: 'DESC' },
      take,
    });
    return { items, total: items.length };
  }
}
