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

  async findRecent(limit = 30, pageRaw = 1) {
    const page = Math.max(1, Number(pageRaw) || 1);
    const pageSize = Math.max(5, Math.min(200, Number(limit) || 30));
    const [items, total] = await this.auditRepo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }
}
