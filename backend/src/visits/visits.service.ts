import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { ReportEntity } from '../entities/report.entity';
import { SubscriberEntity } from '../entities/subscriber.entity';
import { DailyVisitEntity, SiteStatEntity, VisitorLogEntity } from '../entities/visit.entity';

function parseUserAgent(uaRaw: string): { browser: string; os: string; device: string } {
  const ua = uaRaw || '';
  let device = 'Desktop';
  if (/bot|crawl|spider|slurp|headless|lighthouse/i.test(ua)) device = 'Bot';
  else if (/ipad|tablet|playbook|silk/i.test(ua)) device = 'Tablet';
  else if (/mobile|iphone|android/i.test(ua)) device = 'Mobile';

  let os = 'Unknown';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/mac os x/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Unknown';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) browser = 'Chrome';
  else if (/firefox\//i.test(ua)) browser = 'Firefox';
  else if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) browser = 'Safari';
  else if (/okhttp|expo|reactnative/i.test(ua)) browser = 'Mobile App';
  else if (/curl|wget/i.test(ua)) browser = 'CLI';

  return { browser, os, device };
}

function normalizeIp(rawIp: string): string {
  const ip = (rawIp || 'unknown').split(',')[0].trim();
  if (ip === '::1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) return ip.slice(7);
  return ip.slice(0, 64);
}

@Injectable()
export class VisitsService {
  constructor(
    @InjectRepository(SiteStatEntity)
    private readonly statRepo: Repository<SiteStatEntity>,
    @InjectRepository(DailyVisitEntity)
    private readonly dailyRepo: Repository<DailyVisitEntity>,
    @InjectRepository(VisitorLogEntity)
    private readonly visitorLogRepo: Repository<VisitorLogEntity>,
    @InjectRepository(ReportEntity)
    private readonly reportRepo: Repository<ReportEntity>,
    @InjectRepository(SubscriberEntity)
    private readonly subRepo: Repository<SubscriberEntity>
  ) {}

  private todayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  async getVisits(): Promise<{ total: number; today: number }> {
    const stat = await this.statRepo.findOne({ where: { key: 'global' } });
    const daily = await this.dailyRepo.findOne({ where: { day: this.todayKey() } });
    return {
      total: Number(stat?.totalVisits ?? 0),
      today: Number(daily?.visits ?? 0),
    };
  }

  async recordVisit(meta?: {
    ip?: string;
    path?: string;
    referrer?: string;
    userAgent?: string;
  }): Promise<{ total: number; today: number }> {
    const day = this.todayKey();
    await this.statRepo.query(
      `INSERT INTO site_stats (key, "totalVisits", "updatedAt") VALUES ('global', 1, NOW())
       ON CONFLICT (key) DO UPDATE SET "totalVisits" = site_stats."totalVisits" + 1, "updatedAt" = NOW()`
    );
    await this.dailyRepo.query(
      `INSERT INTO daily_visits (day, visits) VALUES ($1, 1)
       ON CONFLICT (day) DO UPDATE SET visits = daily_visits.visits + 1`,
      [day]
    );

    const ua = (meta?.userAgent || '').slice(0, 500);
    const { browser, os, device } = parseUserAgent(ua);
    const log = this.visitorLogRepo.create({
      ip: normalizeIp(meta?.ip || 'unknown'),
      path: (meta?.path || '/').trim().slice(0, 300) || '/',
      referrer: meta?.referrer?.trim() ? meta.referrer.trim().slice(0, 500) : null,
      browser,
      os,
      device,
      userAgent: ua || null,
    });
    await this.visitorLogRepo.save(log);

    return this.getVisits();
  }

  async listVisitors(query: {
    search?: string;
    device?: string;
    limit?: number;
    page?: number;
    pageSize?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(5, Math.min(200, Number(query.pageSize || query.limit) || 25));
    const qb = this.visitorLogRepo.createQueryBuilder('v').orderBy('v.visitedAt', 'DESC');

    if (query.device && ['Desktop', 'Mobile', 'Tablet', 'Bot'].includes(query.device)) {
      qb.andWhere('v.device = :device', { device: query.device });
    }
    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        "(LOWER(v.ip) LIKE :s OR LOWER(v.path) LIKE :s OR LOWER(v.browser) LIKE :s OR LOWER(v.os) LIKE :s OR LOWER(COALESCE(v.referrer, '')) LIKE :s)",
        { s }
      );
    }

    const [[items, total], totalLogs, uniqueRow, dailySummary] = await Promise.all([
      qb
        .skip((page - 1) * pageSize)
        .take(pageSize)
        .getManyAndCount(),
      this.visitorLogRepo.count(),
      this.visitorLogRepo
        .createQueryBuilder('v')
        .select('COUNT(DISTINCT v.ip)', 'uniqueIps')
        .getRawOne<{ uniqueIps: string | null }>(),
      this.dailyRepo.find({ order: { day: 'DESC' }, take: 14 }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      totalLogged: totalLogs,
      uniqueIps: Number(uniqueRow?.uniqueIps ?? 0),
      dailySummary,
    };
  }

  async exportVisitorsCsv(): Promise<string> {
    const rows = await this.visitorLogRepo.find({ order: { visitedAt: 'DESC' }, take: 2000 });
    const escape = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = 'id,ip,path,device,os,browser,referrer,visitedAt';
    const lines = rows.map((r) =>
      [r.id, r.ip, r.path, r.device, r.os, r.browser, r.referrer || '', r.visitedAt.toISOString()]
        .map(escape)
        .join(',')
    );
    return [header, ...lines].join('\n');
  }

  async removeVisitorLog(id: string): Promise<{ deleted: boolean }> {
    const res = await this.visitorLogRepo.delete({ id });
    if (!res.affected) throw new NotFoundException('Visitor log entry not found');
    return { deleted: true };
  }

  async purgeVisitors(olderThanDays: number): Promise<{ deleted: number }> {
    if (olderThanDays <= 0) {
      const res = await this.visitorLogRepo.createQueryBuilder().delete().execute();
      return { deleted: res.affected || 0 };
    }
    const cutoff = new Date(Date.now() - olderThanDays * 24 * 3600 * 1000);
    const res = await this.visitorLogRepo.delete({ visitedAt: LessThan(cutoff) });
    return { deleted: res.affected || 0 };
  }

  async getAdminDashboardStats() {
    const visits = await this.getVisits();
    const [
      totalBugs,
      openBugs,
      totalFeedback,
      activeSubscribers,
      unsubscribedCount,
      uniqueRow,
      recentReports,
    ] = await Promise.all([
      this.reportRepo.count({ where: { type: 'bug' } }),
      this.reportRepo.count({ where: { type: 'bug', status: 'open' } }),
      this.reportRepo.count({ where: { type: 'feedback' } }),
      this.subRepo.count({ where: { status: 'active' } }),
      this.subRepo.count({ where: { status: 'unsubscribed' } }),
      this.visitorLogRepo
        .createQueryBuilder('v')
        .select('COUNT(DISTINCT v.ip)', 'uniqueIps')
        .getRawOne<{ uniqueIps: string | null }>(),
      this.reportRepo.find({ order: { createdAt: 'DESC' }, take: 5 }),
    ]);

    const avgRow = await this.reportRepo
      .createQueryBuilder('r')
      .select('AVG(r.rating)', 'avgRating')
      .where('r.type = :type AND r.rating IS NOT NULL', { type: 'feedback' })
      .getRawOne<{ avgRating: string | null }>();

    return {
      visits: {
        ...visits,
        uniqueIps: Number(uniqueRow?.uniqueIps ?? 0),
      },
      bugs: { total: totalBugs, open: openBugs },
      feedback: {
        total: totalFeedback,
        avgRating: avgRow?.avgRating ? Number(Number(avgRow.avgRating).toFixed(2)) : null,
      },
      subscribers: {
        active: activeSubscribers,
        unsubscribed: unsubscribedCount,
        total: activeSubscribers + unsubscribedCount,
      },
      recentReports,
    };
  }
}
