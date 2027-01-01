import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ReportEntity, type ReportStatus, type ReportType } from '../entities/report.entity';
import type { CreateReportDto, UpdateReportDto } from './report.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(ReportEntity)
    private readonly reportRepo: Repository<ReportEntity>
  ) {}

  async create(dto: CreateReportDto, userAgent?: string): Promise<ReportEntity> {
    const entity = this.reportRepo.create({
      type: dto.type,
      title: dto.title.trim(),
      description: dto.description.trim(),
      toolId: dto.toolId?.trim() || null,
      category: dto.category?.trim() || null,
      severity: dto.severity || 'medium',
      rating: dto.type === 'feedback' ? (dto.rating ?? null) : null,
      name: dto.name?.trim() || null,
      email: dto.email?.trim().toLowerCase() || null,
      platform: dto.platform || 'web',
      pageUrl: dto.pageUrl?.trim() || null,
      userAgent: userAgent ? userAgent.slice(0, 300) : null,
      status: 'open',
    });
    return this.reportRepo.save(entity);
  }

  async findAll(query: { type?: string; status?: string; search?: string }) {
    const qb = this.reportRepo.createQueryBuilder('r').orderBy('r.createdAt', 'DESC');

    if (query.type === 'bug' || query.type === 'feedback') {
      qb.andWhere('r.type = :type', { type: query.type as ReportType });
    }
    if (query.status && ['open', 'in_progress', 'resolved', 'closed'].includes(query.status)) {
      qb.andWhere('r.status = :status', { status: query.status as ReportStatus });
    }
    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(r.title) LIKE :s OR LOWER(r.description) LIKE :s OR LOWER(COALESCE(r.email, \'\')) LIKE :s OR LOWER(COALESCE(r.toolId, \'\')) LIKE :s)',
        { s }
      );
    }

    const items = await qb.take(250).getMany();
    return { items, total: items.length };
  }

  async update(id: string, dto: UpdateReportDto): Promise<ReportEntity> {
    const report = await this.reportRepo.findOne({ where: { id } });
    if (!report) throw new NotFoundException('Report not found');
    if (dto.status !== undefined) report.status = dto.status;
    if (dto.severity !== undefined) report.severity = dto.severity;
    if (dto.adminNote !== undefined) report.adminNote = dto.adminNote.trim() || null;
    return this.reportRepo.save(report);
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const res = await this.reportRepo.delete({ id });
    if (!res.affected) throw new NotFoundException('Report not found');
    return { deleted: true };
  }

  async bulkUpdateStatus(ids: string[], status: ReportStatus): Promise<{ updated: number }> {
    const res = await this.reportRepo.update({ id: In(ids) }, { status });
    return { updated: res.affected || 0 };
  }
}
