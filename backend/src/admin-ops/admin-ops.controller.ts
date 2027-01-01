import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Repository } from 'typeorm';
import { AdminAuthGuard, type AuthenticatedRequest } from '../auth/admin-auth.guard';
import { AnnouncementEntity, type AnnouncementType } from '../entities/announcement.entity';
import { EmailLogEntity } from '../entities/email-log.entity';
import { ReportEntity } from '../entities/report.entity';
import { SubscriberEntity } from '../entities/subscriber.entity';
import { DailyVisitEntity, VisitorLogEntity } from '../entities/visit.entity';
import { MailService } from '../mail/mail.service';
import { AuditService } from './audit.service';

class CreateAnnouncementDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title: string;

  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  message: string;

  @IsOptional()
  @IsIn(['info', 'warning', 'success', 'maintenance'])
  type?: AnnouncementType;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  linkUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  linkLabel?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

class UpdateAnnouncementDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @IsOptional()
  @IsIn(['info', 'warning', 'success', 'maintenance'])
  type?: AnnouncementType;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  linkUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  linkLabel?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

@Controller('api')
export class AdminOpsController {
  constructor(
    @InjectRepository(AnnouncementEntity)
    private readonly annRepo: Repository<AnnouncementEntity>,
    @InjectRepository(VisitorLogEntity)
    private readonly visitorRepo: Repository<VisitorLogEntity>,
    @InjectRepository(DailyVisitEntity)
    private readonly dailyRepo: Repository<DailyVisitEntity>,
    @InjectRepository(ReportEntity)
    private readonly reportRepo: Repository<ReportEntity>,
    @InjectRepository(SubscriberEntity)
    private readonly subRepo: Repository<SubscriberEntity>,
    @InjectRepository(EmailLogEntity)
    private readonly emailLogRepo: Repository<EmailLogEntity>,
    private readonly mailService: MailService,
    private readonly auditService: AuditService
  ) {}

  // Public: Active site banner announcements
  @Get('announcements/active')
  async getActiveAnnouncements() {
    const items = await this.annRepo.find({
      where: { active: true },
      order: { createdAt: 'DESC' },
      take: 3,
    });
    return { items };
  }

  // Admin: CRUD Announcements
  @UseGuards(AdminAuthGuard)
  @Get('admin/announcements')
  async listAnnouncements() {
    const items = await this.annRepo.find({ order: { createdAt: 'DESC' }, take: 50 });
    return { items, total: items.length };
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/announcements')
  async createAnnouncement(@Req() req: AuthenticatedRequest, @Body() dto: CreateAnnouncementDto) {
    const entity = this.annRepo.create({
      title: dto.title.trim(),
      message: dto.message.trim(),
      type: dto.type || 'info',
      linkUrl: dto.linkUrl?.trim() || null,
      linkLabel: dto.linkLabel?.trim() || null,
      active: dto.active ?? true,
    });
    const saved = await this.annRepo.save(entity);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'CREATE_ANNOUNCEMENT',
      target: saved.title,
      details: `type=${saved.type}, active=${saved.active}`,
      ip: req.ip,
    });
    return saved;
  }

  @UseGuards(AdminAuthGuard)
  @Patch('admin/announcements/:id')
  async updateAnnouncement(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateAnnouncementDto
  ) {
    const item = await this.annRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Announcement not found');
    if (dto.title !== undefined) item.title = dto.title.trim();
    if (dto.message !== undefined) item.message = dto.message.trim();
    if (dto.type !== undefined) item.type = dto.type;
    if (dto.linkUrl !== undefined) item.linkUrl = dto.linkUrl.trim() || null;
    if (dto.linkLabel !== undefined) item.linkLabel = dto.linkLabel.trim() || null;
    if (dto.active !== undefined) item.active = dto.active;
    const saved = await this.annRepo.save(item);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'UPDATE_ANNOUNCEMENT',
      target: saved.title,
      details: `active=${saved.active}`,
      ip: req.ip,
    });
    return saved;
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/announcements/:id')
  async deleteAnnouncement(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const item = await this.annRepo.findOne({ where: { id } });
    if (!item) throw new NotFoundException('Announcement not found');
    await this.annRepo.delete({ id });
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'DELETE_ANNOUNCEMENT',
      target: item.title,
      ip: req.ip,
    });
    return { deleted: true };
  }

  // Admin: Analytics Breakdown (Top Pages, Referrers, Devices, Browsers, OS, N-day Daily Trend)
  @UseGuards(AdminAuthGuard)
  @Get('admin/analytics')
  async getAnalytics(@Query('days') daysRaw?: string) {
    const days = Math.max(7, Math.min(90, Number(daysRaw) || 14));
    const [topPaths, topReferrers, devices, browsers, osList, dailyTrendDesc, reportsByTool, emailCounts] =
      await Promise.all([
        this.visitorRepo
          .createQueryBuilder('v')
          .select('v.path', 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy('v.path')
          .orderBy('count', 'DESC')
          .limit(10)
          .getRawMany<{ label: string; count: string }>(),
        this.visitorRepo
          .createQueryBuilder('v')
          .select("COALESCE(NULLIF(TRIM(v.referrer), ''), 'Direct')", 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy("COALESCE(NULLIF(TRIM(v.referrer), ''), 'Direct')")
          .orderBy('count', 'DESC')
          .limit(8)
          .getRawMany<{ label: string; count: string }>(),
        this.visitorRepo
          .createQueryBuilder('v')
          .select('v.device', 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy('v.device')
          .orderBy('count', 'DESC')
          .getRawMany<{ label: string; count: string }>(),
        this.visitorRepo
          .createQueryBuilder('v')
          .select('v.browser', 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy('v.browser')
          .orderBy('count', 'DESC')
          .limit(8)
          .getRawMany<{ label: string; count: string }>(),
        this.visitorRepo
          .createQueryBuilder('v')
          .select('v.os', 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy('v.os')
          .orderBy('count', 'DESC')
          .limit(8)
          .getRawMany<{ label: string; count: string }>(),
        this.dailyRepo.find({ order: { day: 'DESC' }, take: days }),
        this.reportRepo
          .createQueryBuilder('r')
          .select("COALESCE(r.toolId, 'general')", 'label')
          .addSelect('COUNT(*)', 'count')
          .groupBy("COALESCE(r.toolId, 'general')")
          .orderBy('count', 'DESC')
          .limit(8)
          .getRawMany<{ label: string; count: string }>(),
        this.emailLogRepo
          .createQueryBuilder('e')
          .select('e.status', 'status')
          .addSelect('COUNT(*)', 'count')
          .groupBy('e.status')
          .getRawMany<{ status: string; count: string }>(),
      ]);

    const toNums = (arr: { label: string; count: string }[]) =>
      arr.map((x) => ({ label: x.label, count: Number(x.count) }));

    const emailSummary = { sent: 0, failed: 0, skipped: 0 };
    for (const row of emailCounts) {
      if (row.status === 'sent' || row.status === 'failed' || row.status === 'skipped') {
        emailSummary[row.status] = Number(row.count);
      }
    }

    return {
      days,
      topPaths: toNums(topPaths),
      topReferrers: toNums(topReferrers),
      devices: toNums(devices),
      browsers: toNums(browsers),
      os: toNums(osList),
      reportsByTool: toNums(reportsByTool),
      emailSummary,
      dailyTrend: [...dailyTrendDesc].reverse(),
    };
  }

  // Admin: Full JSON Backup Snapshot
  @UseGuards(AdminAuthGuard)
  @Get('admin/backup')
  async exportBackup(@Req() req: AuthenticatedRequest) {
    const [reports, subscribers, announcements, dailyVisits, emailLogs, auditLogs] = await Promise.all([
      this.reportRepo.find({ order: { createdAt: 'DESC' }, take: 2000 }),
      this.subRepo.find({ order: { createdAt: 'DESC' }, take: 5000 }),
      this.annRepo.find({ order: { createdAt: 'DESC' }, take: 200 }),
      this.dailyRepo.find({ order: { day: 'DESC' }, take: 365 }),
      this.emailLogRepo.find({ order: { createdAt: 'DESC' }, take: 1000 }),
      this.auditService.findRecent(500, 1),
    ]);

    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'EXPORT_BACKUP',
      target: 'Full JSON Snapshot',
      details: `reports=${reports.length}, subs=${subscribers.length}, announcements=${announcements.length}`,
      ip: req.ip,
    });

    return {
      exportedAt: new Date().toISOString(),
      exportedBy: req.admin!.email,
      counts: {
        reports: reports.length,
        subscribers: subscribers.length,
        announcements: announcements.length,
        dailyVisits: dailyVisits.length,
        emailLogs: emailLogs.length,
        auditLogs: auditLogs.items.length,
      },
      data: {
        reports,
        subscribers,
        announcements,
        dailyVisits,
        emailLogs,
        auditLogs: auditLogs.items,
      },
    };
  }

  // Admin: System & PostgreSQL Health Telemetry
  @UseGuards(AdminAuthGuard)
  @Get('admin/system')
  async getSystemStatus() {
    const mem = process.memoryUsage();
    const [dbInfo, reportCount, subCount, visitorCount, annCount, emailLogCount] = await Promise.all([
      this.visitorRepo.query('SELECT current_database() AS db, version() AS version'),
      this.reportRepo.count(),
      this.subRepo.count(),
      this.visitorRepo.count(),
      this.annRepo.count(),
      this.emailLogRepo.count(),
    ]);

    return {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
      },
      mail: this.mailService.getStatus(),
      database: {
        name: dbInfo?.[0]?.db || 'paybench',
        version: String(dbInfo?.[0]?.version || 'PostgreSQL').split(',')[0],
        tables: {
          reports: reportCount,
          subscribers: subCount,
          visitorLogs: visitorCount,
          announcements: annCount,
          emailLogs: emailLogCount,
        },
      },
    };
  }

  // Admin: Email Delivery Logs
  @UseGuards(AdminAuthGuard)
  @Get('admin/email-logs')
  getEmailLogs(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('kind') kind?: string,
    @Query('search') search?: string
  ) {
    return this.mailService.listLogs({
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 25,
      status,
      kind,
      search,
    });
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/email-logs/purge')
  async purgeEmailLogs(@Req() req: AuthenticatedRequest, @Query('days') days?: string) {
    const n = days !== undefined ? Number(days) : 30;
    const res = await this.mailService.purgeLogs(Number.isNaN(n) ? 30 : n);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'PURGE_EMAIL_LOGS',
      target: n <= 0 ? 'all email logs' : `older than ${n} days`,
      details: `deleted=${res.deleted}`,
      ip: req.ip,
    });
    return res;
  }

  // Admin: Audit Logs
  @UseGuards(AdminAuthGuard)
  @Get('admin/audit-logs')
  getAuditLogs(
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('search') search?: string
  ) {
    return this.auditService.findRecent(
      pageSize ? Number(pageSize) : limit ? Number(limit) : 30,
      page ? Number(page) : 1,
      search
    );
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/audit-logs/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="paymentstools-audit-logs.csv"')
  exportAuditCsv() {
    return this.auditService.exportCsv();
  }
}
