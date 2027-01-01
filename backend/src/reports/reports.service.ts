import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ReportEntity, type ReportSeverity, type ReportStatus, type ReportType } from '../entities/report.entity';
import { MailService } from '../mail/mail.service';
import type { CreateReportDto, UpdateReportDto } from './report.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(ReportEntity)
    private readonly reportRepo: Repository<ReportEntity>,
    private readonly mailService: MailService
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

  async findAll(query: {
    type?: string;
    status?: string;
    severity?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(5, Math.min(100, Number(query.pageSize) || 20));
    const qb = this.reportRepo.createQueryBuilder('r').orderBy('r.createdAt', 'DESC');

    if (query.type === 'bug' || query.type === 'feedback') {
      qb.andWhere('r.type = :type', { type: query.type as ReportType });
    }
    if (query.status && ['open', 'in_progress', 'resolved', 'closed'].includes(query.status)) {
      qb.andWhere('r.status = :status', { status: query.status as ReportStatus });
    }
    if (query.severity && ['low', 'medium', 'high', 'critical'].includes(query.severity)) {
      qb.andWhere('r.severity = :severity', { severity: query.severity as ReportSeverity });
    }
    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        "(LOWER(r.title) LIKE :s OR LOWER(r.description) LIKE :s OR LOWER(COALESCE(r.email, '')) LIKE :s OR LOWER(COALESCE(r.toolId, '')) LIKE :s)",
        { s }
      );
    }

    const [items, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async exportCsv(): Promise<string> {
    const rows = await this.reportRepo.find({ order: { createdAt: 'DESC' }, take: 2000 });
    const escape = (v: string | number | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = 'id,type,status,severity,rating,toolId,platform,title,description,name,email,adminNote,createdAt';
    const lines = rows.map((r) =>
      [
        r.id,
        r.type,
        r.status,
        r.severity,
        r.rating ?? '',
        r.toolId || '',
        r.platform,
        r.title,
        r.description,
        r.name || '',
        r.email || '',
        r.adminNote || '',
        r.createdAt.toISOString(),
      ]
        .map(escape)
        .join(',')
    );
    return [header, ...lines].join('\n');
  }

  async update(id: string, dto: UpdateReportDto): Promise<ReportEntity> {
    const report = await this.reportRepo.findOne({ where: { id } });
    if (!report) throw new NotFoundException('Report not found');
    if (dto.status !== undefined) report.status = dto.status;
    if (dto.severity !== undefined) report.severity = dto.severity;
    if (dto.adminNote !== undefined) report.adminNote = dto.adminNote.trim() || null;
    return this.reportRepo.save(report);
  }

  async replyToReport(id: string, message: string, status?: ReportStatus) {
    const report = await this.reportRepo.findOne({ where: { id } });
    if (!report) throw new NotFoundException('Report not found');
    if (!report.email) {
      throw new BadRequestException('This report does not have a contact email address');
    }

    const nextStatus = status || report.status;
    const mailResult = await this.mailService.sendReportReplyEmail({
      toEmail: report.email,
      toName: report.name,
      reportTitle: report.title,
      reportType: report.type,
      status: nextStatus,
      replyMessage: message.trim(),
    });

    if (status) {
      report.status = status;
    }
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const replyLine = `[Reply emailed ${stamp}]: ${message.trim()}`;
    report.adminNote = report.adminNote ? `${report.adminNote}\n${replyLine}` : replyLine;
    await this.reportRepo.save(report);

    return {
      sent: mailResult.sent,
      error: mailResult.error,
      report,
    };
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

  async bulkRemove(ids: string[]): Promise<{ deleted: number }> {
    const res = await this.reportRepo.delete({ id: In(ids) });
    return { deleted: res.affected || 0 };
  }
}
